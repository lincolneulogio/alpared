import "server-only";

import { and, eq } from "drizzle-orm";
import { after } from "next/server";
import { ulid } from "ulid";

import { db } from "@/lib/db";
import { newsletterDeliveries } from "@/lib/db/schema/commerce";
import { newsletterCampaigns, newsletterSubscriptions } from "@/lib/db/schema/leads";
import { env } from "@/lib/env";
import { sendEmail } from "@/lib/email";
import { logger } from "@/lib/logger";
import { createUnsubscribeToken } from "@/lib/newsletter";
import { notifyUsersWithPreference } from "@/lib/notifications";

const BATCH = 20;

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character] ?? character);
}

export async function enqueueCampaign(campaignId: string) {
  const subscribers = await db
    .select({ id: newsletterSubscriptions.id, email: newsletterSubscriptions.email })
    .from(newsletterSubscriptions)
    .where(eq(newsletterSubscriptions.active, true));
  if (subscribers.length === 0) return 0;
  await db.insert(newsletterDeliveries).values(subscribers.map((subscriber) => ({
    id: ulid(),
    campaignId,
    subscriptionId: subscriber.id,
    email: subscriber.email,
    status: "pending",
  }))).onConflictDoNothing();
  return subscribers.length;
}

export async function dispatchCampaign(campaignId: string): Promise<void> {
  const [campaign] = await db.select().from(newsletterCampaigns).where(eq(newsletterCampaigns.id, campaignId)).limit(1);
  if (!campaign) return;
  const pending = await db
    .select()
    .from(newsletterDeliveries)
    .where(and(eq(newsletterDeliveries.campaignId, campaignId), eq(newsletterDeliveries.status, "pending")))
    .limit(BATCH);

  for (const delivery of pending) {
    const unsubscribeUrl = new URL("/newsletter/baja", env.NEXT_PUBLIC_APP_URL);
    unsubscribeUrl.searchParams.set("token", createUnsubscribeToken(delivery.subscriptionId));
    try {
      await sendEmail({
        to: delivery.email,
        subject: campaign.subject,
        text: `${campaign.content}\n\nDejar de recibir estos correos: ${unsubscribeUrl.toString()}`,
        html: `<div style="font-family:Arial,sans-serif;white-space:pre-wrap">${escapeHtml(campaign.content)}</div><p><a href="${escapeHtml(unsubscribeUrl.toString())}">Cancelar suscripción</a></p>`,
      });
      await db.update(newsletterDeliveries).set({ status: "sent" }).where(eq(newsletterDeliveries.id, delivery.id));
    } catch (cause) {
      await db.update(newsletterDeliveries).set({ status: "failed" }).where(eq(newsletterDeliveries.id, delivery.id));
      logger.error("Fallo un correo de campaña", { campaignId, cause: cause instanceof Error ? cause.message : "error" });
    }
  }

  const [stillPending] = await db
    .select({ id: newsletterDeliveries.id })
    .from(newsletterDeliveries)
    .where(and(eq(newsletterDeliveries.campaignId, campaignId), eq(newsletterDeliveries.status, "pending")))
    .limit(1);

  if (stillPending) {
    after(() => dispatchCampaign(campaignId));
    return;
  }

  const sentRows = await db
    .select({ id: newsletterDeliveries.id })
    .from(newsletterDeliveries)
    .where(and(eq(newsletterDeliveries.campaignId, campaignId), eq(newsletterDeliveries.status, "sent")));
  await db.update(newsletterCampaigns).set({
    status: "sent",
    recipientCount: sentRows.length,
    sentAt: new Date(),
    lastError: null,
  }).where(eq(newsletterCampaigns.id, campaignId));

  const preference = campaign.notificationType === "promociones" ? "promos" : campaign.notificationType === "novedades" ? "nuevos" : "fundo";
  try {
    await notifyUsersWithPreference({
      preference,
      type: campaign.notificationType,
      title: campaign.title,
      text: campaign.content.slice(0, 500),
      href: campaign.notificationType === "fundo" ? "/nosotros" : "/catalogo",
    });
  } catch (cause) {
    logger.error("No se pudieron crear notificaciones de la campaña", { campaignId, cause: cause instanceof Error ? cause.message : "error" });
  }
}
