import { desc, eq } from "drizzle-orm";
import { z } from "zod";

import { requireSiteStaff as checkStaffAccess } from "@/app/api/admin/site/auth";
import { db } from "@/lib/db";
import { newsletterSubscriptions } from "@/lib/db/schema/leads";

const subscriptionInput = z.object({ id: z.string().trim().min(1), active: z.boolean() }).strict();

async function requireSiteStaff() {
  return checkStaffAccess({ module: "leads" });
}

export async function GET() {
  const error = await requireSiteStaff();
  if (error) return error;
  const subscribers = await db.select().from(newsletterSubscriptions).orderBy(desc(newsletterSubscriptions.createdAt));
  return Response.json({ subscribers }, { headers: { "Cache-Control": "no-store" } });
}

export async function PATCH(request: Request) {
  const error = await requireSiteStaff();
  if (error) return error;
  const parsed = subscriptionInput.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Actualización de suscriptor inválida" }, { status: 400 });
  const [subscriber] = await db.update(newsletterSubscriptions)
    .set({ active: parsed.data.active })
    .where(eq(newsletterSubscriptions.id, parsed.data.id))
    .returning();
  if (!subscriber) return Response.json({ error: "Suscriptor no encontrado" }, { status: 404 });
  return Response.json(subscriber);
}
