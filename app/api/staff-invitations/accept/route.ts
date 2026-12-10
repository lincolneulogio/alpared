import { createHash } from "node:crypto";
import { hashPassword } from "better-auth/crypto";
import { and, eq, gt, sql } from "drizzle-orm";
import { z } from "zod";
import { ulid } from "ulid";

import { db } from "@/lib/db";
import { account, staffInvitation, user } from "@/lib/db/schema/auth";
import { auditLog } from "@/lib/db/schema/audit";
import { passwordSchema } from "@/lib/validations/auth";
import { invalidInput } from "@/lib/validations/errors";
import { RATE_LIMITS, enforceRateLimit } from "@/lib/rate-limit";

const acceptInput = z.object({
  token: z.string().min(40).max(64),
  password: passwordSchema,
}).strict();

function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export async function POST(request: Request) {
  const limited = await enforceRateLimit(request, RATE_LIMITS.staffInvitation);
  if (limited) return limited;

  const parsed = acceptInput.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return invalidInput(parsed.error);
  }

  const tokenHash = hashToken(parsed.data.token);
  const now = new Date();
  const [invitation] = await db.select({ email: staffInvitation.email })
    .from(staffInvitation).where(and(
      eq(staffInvitation.tokenHash, tokenHash),
      gt(staffInvitation.expiresAt, now),
    )).limit(1);
  if (!invitation) {
    return Response.json({ error: "La invitación es inválida o ya venció. Solicita una nueva." }, { status: 410 });
  }

  const passwordHash = await hashPassword(parsed.data.password);
  const result = await db.transaction(async (tx) => {
    const [lockedInvitation] = await tx.select({
      id: staffInvitation.id,
      name: staffInvitation.name,
      email: staffInvitation.email,
    }).from(staffInvitation).where(and(
      eq(staffInvitation.tokenHash, tokenHash),
      gt(staffInvitation.expiresAt, new Date()),
    )).for("update").limit(1);
    if (!lockedInvitation) return { status: 410 as const, error: "La invitación es inválida o ya venció. Solicita una nueva." };

    const [existingUser] = await tx.select({ id: user.id }).from(user)
      .where(sql`lower(${user.email}) = ${lockedInvitation.email.toLowerCase()}`).limit(1);
    if (existingUser) {
      await tx.delete(staffInvitation).where(eq(staffInvitation.id, lockedInvitation.id));
      return { status: 409 as const, error: "Ya existe una cuenta con ese correo. Contacta con el administrador." };
    }

    const userId = ulid();
    await tx.insert(user).values({
      id: userId,
      name: lockedInvitation.name,
      email: lockedInvitation.email,
      emailVerified: true,
      isActive: true,
      role: "ADMIN",
      createdAt: now,
      updatedAt: now,
    });
    await tx.insert(account).values({
      id: ulid(),
      accountId: userId,
      providerId: "credential",
      userId,
      password: passwordHash,
      createdAt: now,
      updatedAt: now,
    });
    await tx.insert(auditLog).values({
      id: ulid(),
      actorId: userId,
      actorName: lockedInvitation.name,
      action: "Aceptó la invitación y activó su cuenta de personal",
      module: "Personal",
      createdAt: now,
    });
    await tx.delete(staffInvitation).where(eq(staffInvitation.id, lockedInvitation.id));
    return { status: 201 as const };
  });

  if (result.status !== 201) return Response.json({ error: result.error }, { status: result.status });
  return Response.json({ ok: true }, { status: 201 });
}
