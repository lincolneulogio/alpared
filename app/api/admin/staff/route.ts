import { and, desc, eq, gt, sql } from "drizzle-orm";
import { randomBytes, createHash } from "node:crypto";

import { z } from "zod";
import { ulid } from "ulid";

import { createAuthEmailHtml, sendEmail } from "@/lib/email";
import { db } from "@/lib/db";
import { session, staffInvitation, user } from "@/lib/db/schema/auth";
import { auditLog } from "@/lib/db/schema/audit";
import { env } from "@/lib/env";
import { getSiteStaffSession } from "@/app/api/admin/site/auth";
import { logger } from "@/lib/logger";

const inviteInput = z
  .object({
    name: z.string().trim().min(2).max(120),
    email: z
      .email()
      .max(254)
      .transform((email) => email.trim().toLowerCase()),
  })
  .strict();

const updateInput = z
  .object({
    id: z.string().trim().min(1),
    role: z.enum(["CUSTOMER", "ADMIN"]).optional(),
    isActive: z.boolean().optional(),
  })
  .strict()
  .refine((value) => value.role !== undefined || value.isActive !== undefined);

async function authorize() {
  const result = await getSiteStaffSession(true);
  if (result.error)
    return { currentSession: null, error: result.error } as const;
  return { currentSession: result.session, error: null } as const;
}

function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export async function GET() {
  const { error } = await authorize();
  if (error) return error;

  const now = new Date();
  const [staffUsers, recentSessions, invitations] = await Promise.all([
    db
      .select({
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        active: user.isActive,
      })
      .from(user)
      .orderBy(desc(user.createdAt)),
    db
      .select({ userId: session.userId, updatedAt: session.updatedAt })
      .from(session)
      .orderBy(desc(session.updatedAt)),
    db
      .select({
        id: staffInvitation.id,
        name: staffInvitation.name,
        email: staffInvitation.email,
        expiresAt: staffInvitation.expiresAt,
      })
      .from(staffInvitation)
      .where(gt(staffInvitation.expiresAt, now))
      .orderBy(desc(staffInvitation.createdAt)),
  ]);

  const lastActivityByUser = new Map<string, Date>();
  for (const item of recentSessions) {
    if (!lastActivityByUser.has(item.userId))
      lastActivityByUser.set(item.userId, item.updatedAt);
  }

  return Response.json(
    {
      users: staffUsers.map((staffUser) => ({
        ...staffUser,
        lastActivity:
          lastActivityByUser.get(staffUser.id)?.toLocaleString("es-PE", {
            day: "numeric",
            month: "short",
            year: "numeric",
            hour: "numeric",
            minute: "2-digit",
          }) ?? "Sin actividad",
      })),
      invitations: invitations.map((invitation) => ({
        ...invitation,
        expiresAt: invitation.expiresAt.toISOString(),
      })),
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}

export async function POST(request: Request) {
  const { currentSession, error } = await authorize();
  if (error) return error;

  const parsed = inviteInput.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return Response.json(
      {
        error:
          parsed.error.issues[0]?.message ?? "Datos de invitación inválidos",
      },
      { status: 400 },
    );
  }

  const email = parsed.data.email;
  const [existingUser] = await db
    .select({ id: user.id })
    .from(user)
    .where(sql`lower(${user.email}) = ${email}`)
    .limit(1);
  if (existingUser) {
    return Response.json(
      {
        error:
          "Ya existe una cuenta con ese correo. Puedes cambiar su rol desde la lista.",
      },
      { status: 409 },
    );
  }

  const now = new Date();
  await db
    .delete(staffInvitation)
    .where(
      and(
        sql`lower(${staffInvitation.email}) = ${email}`,
        sql`${staffInvitation.expiresAt} <= ${now}`,
      ),
    );
  const [pendingInvitation] = await db
    .select({ id: staffInvitation.id })
    .from(staffInvitation)
    .where(sql`lower(${staffInvitation.email}) = ${email}`)
    .limit(1);
  if (pendingInvitation) {
    return Response.json(
      { error: "Ya hay una invitación vigente para ese correo." },
      { status: 409 },
    );
  }

  const token = randomBytes(32).toString("base64url");
  const invitationId = ulid();
  const expiresAt = new Date(now.getTime() + 48 * 60 * 60 * 1000);
  try {
    await db.insert(staffInvitation).values({
      id: invitationId,
      name: parsed.data.name,
      email,
      tokenHash: hashToken(token),
      invitedBy: currentSession.user.id,
      expiresAt,
    });
  } catch {
    return Response.json(
      {
        error:
          "No se pudo crear la invitación. Revisa si ya existe una pendiente.",
      },
      { status: 409 },
    );
  }

  const invitationUrl = `${env.NEXT_PUBLIC_APP_URL}/invitacion?token=${encodeURIComponent(token)}`;
  try {
    await sendEmail({
      to: email,
      subject: "Invitación al equipo de AlpaRed",
      text: `Hola ${parsed.data.name},\n\nTe invitaron a formar parte del equipo de AlpaRed. Para activar tu cuenta de personal y crear tu contraseña, abre este enlace antes de 48 horas:\n${invitationUrl}\n\nSi no esperabas esta invitación, puedes ignorar este mensaje.`,
      html: await createAuthEmailHtml({
        name: parsed.data.name,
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
  } catch {
    await db
      .delete(staffInvitation)
      .where(eq(staffInvitation.id, invitationId));
    return Response.json(
      {
        error:
          "No se pudo enviar el correo de invitación. Verifica la configuración del servicio de correo e inténtalo nuevamente.",
      },
      { status: 502 },
    );
  }

  await db
    .insert(auditLog)
    .values({
      id: ulid(),
      actorId: currentSession.user.id,
      actorName: currentSession.user.name,
      action: `Invitó a ${parsed.data.name} (${email}) como ADMIN`,
      module: "Personal",
    })
    .catch((auditError: unknown) => {
      logger.error("No se pudo registrar la auditoría de invitación de personal", {
        actorId: currentSession.user.id,
        cause: auditError instanceof Error ? auditError.message : "error",
      });
    });

  return Response.json({ ok: true }, { status: 201 });
}

export async function PATCH(request: Request) {
  const { currentSession, error } = await authorize();
  if (error) return error;

  const parsed = updateInput.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return Response.json(
      { error: "Actualización de personal inválida" },
      { status: 400 },
    );
  }

  const result = await db.transaction(async (tx) => {
    const [target] = await tx
      .select({
        id: user.id,
        name: user.name,
        role: user.role,
        isActive: user.isActive,
      })
      .from(user)
      .where(eq(user.id, parsed.data.id))
      .for("update")
      .limit(1);
    if (!target)
      return { status: 404 as const, error: "Usuario no encontrado" };
    if (target.role === "SUPERADMIN")
      return {
        status: 403 as const,
        error:
          "El acceso de SUPERADMIN no se puede modificar desde esta pantalla",
      };
    if (
      currentSession.user.id === target.id &&
      (parsed.data.isActive === false || parsed.data.role === "CUSTOMER")
    ) {
      return {
        status: 400 as const,
        error: "No puedes retirar tu propio acceso de personal",
      };
    }

    const roleChanged =
      parsed.data.role !== undefined && parsed.data.role !== target.role;
    const activeChanged =
      parsed.data.isActive !== undefined &&
      parsed.data.isActive !== target.isActive;
    const [updated] = await tx
      .update(user)
      .set({
        ...(parsed.data.role !== undefined ? { role: parsed.data.role } : {}),
        ...(parsed.data.isActive !== undefined
          ? { isActive: parsed.data.isActive }
          : {}),
      })
      .where(eq(user.id, target.id))
      .returning({ id: user.id, role: user.role, active: user.isActive });

    if (roleChanged || parsed.data.isActive === false) {
      await tx.delete(session).where(eq(session.userId, target.id));
    }
    const actions = [
      roleChanged
        ? `Cambió el rol de ${target.name} a ${parsed.data.role}`
        : "",
      activeChanged
        ? `${parsed.data.isActive ? "Activó" : "Retiró"} el acceso de ${target.name}`
        : "",
    ].filter(Boolean);
    if (actions.length > 0) {
      await tx.insert(auditLog).values({
        id: ulid(),
        actorId: currentSession.user.id,
        actorName: currentSession.user.name,
        action: actions.join("; "),
        module: "Personal",
      });
    }
    return { status: 200 as const, user: updated };
  });

  if (result.status !== 200)
    return Response.json({ error: result.error }, { status: result.status });
  return Response.json(result.user);
}

export async function DELETE(request: Request) {
  const { currentSession, error } = await authorize();
  if (error) return error;

  const parsed = z
    .object({ id: z.string().trim().min(1) })
    .strict()
    .safeParse(await request.json().catch(() => null));
  if (!parsed.success)
    return Response.json({ error: "Invitación inválida" }, { status: 400 });

  const deleted = await db.transaction(async (tx) => {
    const [invitation] = await tx
      .select({ name: staffInvitation.name, email: staffInvitation.email })
      .from(staffInvitation)
      .where(eq(staffInvitation.id, parsed.data.id))
      .for("update")
      .limit(1);
    if (!invitation) return false;

    await tx
      .delete(staffInvitation)
      .where(eq(staffInvitation.id, parsed.data.id));
    await tx.insert(auditLog).values({
      id: ulid(),
      actorId: currentSession.user.id,
      actorName: currentSession.user.name,
      action: `Canceló la invitación de ${invitation.name} (${invitation.email})`,
      module: "Personal",
    });
    return true;
  });
  if (!deleted)
    return Response.json(
      { error: "La invitación ya no existe" },
      { status: 404 },
    );
  return Response.json({ ok: true });
}
