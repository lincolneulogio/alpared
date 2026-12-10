import { and, desc, eq } from "drizzle-orm";
import { ulid } from "ulid";
import { z } from "zod";

import { requireSiteStaff } from "@/lib/admin/server-auth";
import { db } from "@/lib/db";
import { newsletterCampaigns } from "@/lib/db/schema/leads";
import { invalidInput } from "@/lib/validations/errors";

const campaignInput = z.object({
  title: z.string().trim().min(2).max(120),
  subject: z.string().trim().min(2).max(180),
  content: z.string().trim().min(5).max(12000),
  notificationType: z.enum(["promociones", "novedades", "fundo"]),
}).strict();
const updateInput = campaignInput.extend({ id: z.string().trim().min(1) }).strict();

const VIEW_ACCESS = { permission: ["campaigns.view", "campaigns.create", "campaigns.update", "campaigns.delete", "campaigns.send"] } as const;

export async function GET() {
  const error = await requireSiteStaff(VIEW_ACCESS);
  if (error) return error;
  const campaigns = await db.select().from(newsletterCampaigns).orderBy(desc(newsletterCampaigns.createdAt));
  return Response.json({ campaigns }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  const error = await requireSiteStaff({ permission: "campaigns.create" });
  if (error) return error;
  const parsed = campaignInput.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return invalidInput(parsed.error);
  const [campaign] = await db.insert(newsletterCampaigns).values({ id: ulid(), ...parsed.data }).returning();
  return Response.json(campaign, { status: 201 });
}

export async function PATCH(request: Request) {
  const error = await requireSiteStaff({ permission: "campaigns.update" });
  if (error) return error;
  const parsed = updateInput.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return invalidInput(parsed.error);
  const { id, ...content } = parsed.data;
  const [campaign] = await db.update(newsletterCampaigns)
    .set(content)
    .where(and(eq(newsletterCampaigns.id, id), eq(newsletterCampaigns.status, "draft")))
    .returning();
  if (!campaign) return Response.json({ error: "La campaña no existe o ya no es un borrador editable" }, { status: 409 });
  return Response.json(campaign);
}

export async function DELETE(request: Request) {
  const error = await requireSiteStaff({ permission: "campaigns.delete" });
  if (error) return error;
  const id = new URL(request.url).searchParams.get("id");
  if (!id) return Response.json({ error: "Falta el identificador de campaña" }, { status: 400 });
  const [campaign] = await db.delete(newsletterCampaigns)
    .where(and(eq(newsletterCampaigns.id, id), eq(newsletterCampaigns.status, "draft")))
    .returning({ id: newsletterCampaigns.id });
  if (!campaign) return Response.json({ error: "La campaña no existe o ya no es un borrador eliminable" }, { status: 409 });
  return Response.json({ ok: true });
}
