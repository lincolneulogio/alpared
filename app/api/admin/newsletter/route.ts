import { desc, eq } from "drizzle-orm";
import { z } from "zod";

import { requireSiteStaff } from "@/lib/admin/server-auth";
import { db } from "@/lib/db";
import { newsletterSubscriptions } from "@/lib/db/schema/leads";
import { invalidInput } from "@/lib/validations/errors";

const subscriptionInput = z.object({ id: z.string().trim().min(1), active: z.boolean() }).strict();

export async function GET() {
  const error = await requireSiteStaff({ permission: ["newsletter.view", "newsletter.update"] });
  if (error) return error;
  const subscribers = await db.select().from(newsletterSubscriptions).orderBy(desc(newsletterSubscriptions.createdAt));
  return Response.json({ subscribers }, { headers: { "Cache-Control": "no-store" } });
}

export async function PATCH(request: Request) {
  const error = await requireSiteStaff({ permission: "newsletter.update" });
  if (error) return error;
  const parsed = subscriptionInput.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return invalidInput(parsed.error);
  const [subscriber] = await db.update(newsletterSubscriptions)
    .set({ active: parsed.data.active })
    .where(eq(newsletterSubscriptions.id, parsed.data.id))
    .returning();
  if (!subscriber) return Response.json({ error: "Suscriptor no encontrado" }, { status: 404 });
  return Response.json(subscriber);
}
