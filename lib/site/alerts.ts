import "server-only";

import { sendEmail } from "@/lib/email";
import { getStoreSettings } from "@/lib/site/queries";

export type AdminAlertChannel = "orders" | "payments" | "stock";

function escapeHtml(value: string): string {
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

export async function sendConfiguredAdminAlert(
  channel: AdminAlertChannel,
  subject: string,
  message: string,
  html?: string,
): Promise<void> {
  try {
    const settings = await getStoreSettings();
    if (!settings.mailAlerts[channel]) return;

    const safeSubject = subject.replace(/[\r\n]+/g, " ").slice(0, 180);
    await sendEmail({
      to: settings.notificationEmail,
      subject: safeSubject,
      text: message,
      html: html ?? `<main style="font-family:Arial,sans-serif;color:#24332d"><h1>${escapeHtml(safeSubject)}</h1><pre style="white-space:pre-wrap;font:14px/1.6 Arial,sans-serif">${escapeHtml(message)}</pre></main>`,
    });
  } catch (error) {
    console.error(`[admin alert:${channel}] No se pudo enviar el correo`, error);
  }
}
