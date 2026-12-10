import { ulid } from "ulid";

import { db } from "@/lib/db";
import { contactMessages } from "@/lib/db/schema/leads";
import { sendEmail } from "@/lib/email";
import { getStoreSettings } from "@/lib/site/queries";
import { contactMessageInput } from "@/lib/validations/leads";
import { logger } from "@/lib/logger";
import { invalidInput } from "@/lib/validations/errors";
import { RATE_LIMITS, enforceRateLimit } from "@/lib/rate-limit";

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (character) => {
    const entities: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };
    return entities[character];
  });
}

export async function POST(request: Request) {
  const limited = await enforceRateLimit(request, RATE_LIMITS.contact);
  if (limited) return limited;

  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return Response.json({ error: "Datos de contacto inválidos" }, { status: 400 });
  }

  if (typeof body.website === "string" && body.website.trim()) {
    return Response.json({ ok: true });
  }

  const parsed = contactMessageInput.safeParse(body);
  if (!parsed.success) {
    return invalidInput(parsed.error);
  }

  const input = parsed.data;
  try {
    await db.insert(contactMessages).values({
      id: ulid(),
      name: input.name,
      email: input.email,
      phone: input.phone,
      subject: input.subject,
      message: input.message,
    });
  } catch (error) {
    logger.error("No se pudo guardar la consulta de contacto", {
      cause: error instanceof Error ? error.message : "error",
    });
    return Response.json({ error: "No pudimos guardar tu mensaje. Inténtalo de nuevo." }, { status: 500 });
  }

  try {
    const settings = await getStoreSettings();
    const name = escapeHtml(input.name);
    const email = escapeHtml(input.email);
    const phone = escapeHtml(input.phone ?? "No indicado");
    const subject = escapeHtml(input.subject);
    const message = escapeHtml(input.message).replace(/\r?\n/g, "<br>");

    await sendEmail({
      to: settings.notificationEmail,
      replyTo: input.email,
      subject: `Nueva consulta web: ${input.subject}`,
      text: `Nombre: ${input.name}\nCorreo: ${input.email}\nTeléfono: ${input.phone ?? "No indicado"}\nAsunto: ${input.subject}\n\n${input.message}`,
      html: `<h2>Nueva consulta desde la web</h2><p><strong>Nombre:</strong> ${name}</p><p><strong>Correo:</strong> ${email}</p><p><strong>Teléfono:</strong> ${phone}</p><p><strong>Asunto:</strong> ${subject}</p><p>${message}</p>`,
    });
  } catch (error) {
    logger.error("La consulta quedó guardada, pero no se pudo enviar el aviso por correo", {
      cause: error instanceof Error ? error.message : "error",
    });
  }

  return Response.json({ ok: true }, { status: 201 });
}
