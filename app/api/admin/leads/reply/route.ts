import { eq } from "drizzle-orm";
import { z } from "zod";

import { requireSiteStaff as checkStaffAccess } from "@/app/api/admin/site/auth";
import { db } from "@/lib/db";
import { contactMessages } from "@/lib/db/schema/leads";
import { sendEmail } from "@/lib/email";
import { logger } from "@/lib/logger";

const replyInput = z.object({
  id: z.string().trim().min(1),
  message: z.string().trim().min(2).max(5000),
}).strict();

async function requireSiteStaff() {
  return checkStaffAccess({ module: "leads" });
}

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character]!);
}

export async function POST(request: Request) {
  const error = await requireSiteStaff();
  if (error) return error;

  const parsed = replyInput.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "La respuesta debe tener entre 2 y 5000 caracteres" }, { status: 400 });

  const [lead] = await db.select().from(contactMessages).where(eq(contactMessages.id, parsed.data.id)).limit(1);
  if (!lead) return Response.json({ error: "Consulta no encontrada" }, { status: 404 });

  try {
    const message = parsed.data.message;
    await sendEmail({
      to: lead.email,
      subject: `Re: ${lead.subject}`,
      text: `Hola ${lead.name},\n\n${message}\n\nSaludos,\nEquipo AlpaRed`,
      html: `<p>Hola ${escapeHtml(lead.name)},</p><p>${escapeHtml(message).replace(/\r?\n/g, "<br>")}</p><p>Saludos,<br>Equipo AlpaRed</p>`,
    });
  } catch (cause) {
    logger.error("No se pudo enviar la respuesta de contacto por correo", {
      leadId: lead.id,
      email: lead.email,
      cause: cause instanceof Error ? cause.message : "error",
    });
    return Response.json({ error: "No se pudo enviar el correo. La consulta sigue sin cambios." }, { status: 502 });
  }

  const [updated] = await db.update(contactMessages)
    .set({ adminResponse: parsed.data.message, respondedAt: new Date(), status: "resolved" })
    .where(eq(contactMessages.id, lead.id))
    .returning();
  return Response.json(updated);
}
