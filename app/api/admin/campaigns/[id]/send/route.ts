import { and, eq, inArray } from "drizzle-orm";
import { z } from "zod";

import { requireSiteStaff as checkStaffAccess } from "@/app/api/admin/site/auth";
import { db } from "@/lib/db";
import { newsletterCampaigns } from "@/lib/db/schema/leads";
import { dispatchCampaign, enqueueCampaign } from "@/lib/newsletter/dispatch";
import { logger } from "@/lib/logger";

async function requireSiteStaff() {
  return checkStaffAccess({ module: "leads" });
}

export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const error = await requireSiteStaff();
  if (error) return error;
  const { id } = await params;
  if (!z.string().min(1).safeParse(id).success) return Response.json({ error: "Campaña inválida" }, { status: 400 });

  const queued = await enqueueCampaign(id);
  if (queued === 0) return Response.json({ error: "No hay suscriptores activos" }, { status: 409 });

  const [campaign] = await db.update(newsletterCampaigns)
    .set({ status: "sending", lastError: null })
    .where(and(eq(newsletterCampaigns.id, id), inArray(newsletterCampaigns.status, ["draft", "failed", "sending"])))
    .returning();
  if (!campaign) return Response.json({ error: "La campaña no existe o ya fue enviada" }, { status: 409 });

  try {
    await dispatchCampaign(id);
    const [current] = await db.select().from(newsletterCampaigns).where(eq(newsletterCampaigns.id, id)).limit(1);
    return Response.json(current ?? campaign);
  } catch (cause) {
    const reason = cause instanceof Error ? cause.message.slice(0, 500) : "Error de envío desconocido";
    logger.error("La cola de la campaña se detuvo", { id, cause: reason });
    await db.update(newsletterCampaigns).set({ status: "failed", lastError: reason }).where(eq(newsletterCampaigns.id, id));
    return Response.json({ error: "El envío quedó en cola y puede reanudarse." }, { status: 502 });
  }
}
