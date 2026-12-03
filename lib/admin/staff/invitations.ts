import { and, eq, sql } from "drizzle-orm";
import { createHash, randomBytes } from "node:crypto";
import { ulid } from "ulid";

import { recordAudit, type AuditActor } from "@/lib/admin/audit";
import { db } from "@/lib/db";
import { staffInvitation, user } from "@/lib/db/schema/auth";
import { createAuthEmailHtml, sendEmail } from "@/lib/email";
import { env } from "@/lib/env";
import { logger } from "@/lib/logger";
import type { InviteInput } from "@/lib/admin/staff/schemas";

const INVITATION_TTL_MS = 48 * 60 * 60 * 1000;

export type StaffMutationResult =
  | { ok: true }
  | { ok: false; status: 400 | 403 | 404 | 409 | 502; error: string };

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

async function sendInvitationEmail(email: string, name: string, invitationUrl: string): Promise<void> {
  await sendEmail({
    to: email,
    subject: "Invitación al equipo de AlpaRed",
    text: `Hola ${name},\n\nTe invitaron a formar parte del equipo de AlpaRed. Para activar tu cuenta de personal y crear tu contraseña, abre este enlace antes de 48 horas:\n${invitationUrl}\n\nSi no esperabas esta invitación, puedes ignorar este mensaje.`,
    html: await createAuthEmailHtml({
      name,
      preheader: "Activa tu cuenta de personal en AlpaRed.",
      heading: "Te invitamos al equipo",
      message:
        "Usa el siguiente enlace para activar tu cuenta de personal y crear una contraseña segura. El enlace es de un solo uso y vence en 48 horas.",
      actionLabel: "Aceptar invitación",
      url: invitationUrl,
      footer:
        "Si no esperabas esta invitación, puedes ignorar este mensaje. No se activará ninguna cuenta hasta que completes este paso.",
    }),
  });
}

async function findConflict(email: string, now: Date): Promise<string | null> {
  const [existingUser] = await db
    .select({ id: user.id })
    .from(user)
    .where(sql`lower(${user.email}) = ${email}`)
    .limit(1);
  if (existingUser) return "Ya existe una cuenta con ese correo. Puedes cambiar su rol desde la lista.";

  await db
    .delete(staffInvitation)
    .where(and(sql`lower(${staffInvitation.email}) = ${email}`, sql`${staffInvitation.expiresAt} <= ${now}`));
  const [pendingInvitation] = await db
    .select({ id: staffInvitation.id })
    .from(staffInvitation)
    .where(sql`lower(${staffInvitation.email}) = ${email}`)
    .limit(1);
  return pendingInvitation ? "Ya hay una invitación vigente para ese correo." : null;
}

export async function inviteStaffMember(actor: AuditActor, input: InviteInput): Promise<StaffMutationResult> {
  const { name, email } = input;
  const now = new Date();
  const conflict = await findConflict(email, now);
  if (conflict) return { ok: false, status: 409, error: conflict };

  const token = randomBytes(32).toString("base64url");
  const invitationId = ulid();
  try {
    await db.insert(staffInvitation).values({
      id: invitationId,
      name,
      email,
      tokenHash: hashToken(token),
      invitedBy: actor.id,
      expiresAt: new Date(now.getTime() + INVITATION_TTL_MS),
    });
  } catch {
    return { ok: false, status: 409, error: "No se pudo crear la invitación. Revisa si ya existe una pendiente." };
  }

  try {
    await sendInvitationEmail(email, name, `${env.NEXT_PUBLIC_APP_URL}/invitacion?token=${encodeURIComponent(token)}`);
  } catch {
    await db.delete(staffInvitation).where(eq(staffInvitation.id, invitationId));
    return {
      ok: false,
      status: 502,
      error: "No se pudo enviar el correo de invitación. Verifica la configuración del servicio de correo e inténtalo nuevamente.",
    };
  }

  await recordAudit(db, actor, `Invitó a ${name} (${email}) como ADMIN`, "Personal").catch((auditError: unknown) => {
    logger.error("No se pudo registrar la auditoría de invitación de personal", {
      actorId: actor.id,
      cause: auditError instanceof Error ? auditError.message : "error",
    });
  });
  return { ok: true };
}

export async function cancelStaffInvitation(actor: AuditActor, id: string): Promise<StaffMutationResult> {
  const found = await db.transaction(async (tx) => {
    const [invitation] = await tx
      .select({ name: staffInvitation.name, email: staffInvitation.email })
      .from(staffInvitation)
      .where(eq(staffInvitation.id, id))
      .for("update")
      .limit(1);
    if (!invitation) return false;

    await tx.delete(staffInvitation).where(eq(staffInvitation.id, id));
    await recordAudit(tx, actor, `Canceló la invitación de ${invitation.name} (${invitation.email})`, "Personal");
    return true;
  });
  return found ? { ok: true } : { ok: false, status: 404, error: "La invitación ya no existe" };
}
