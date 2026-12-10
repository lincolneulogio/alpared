import { eq } from "drizzle-orm";
import { z } from "zod";

import { db } from "@/lib/db";
import { newsletterSubscriptions } from "@/lib/db/schema/leads";
import { verifyUnsubscribeToken } from "@/lib/newsletter";
import { RATE_LIMITS, enforceRateLimit } from "@/lib/rate-limit";

export async function POST(request: Request) {
  const limited = await enforceRateLimit(request, RATE_LIMITS.newsletterUnsubscribe);
  if (limited) return limited;
  const parsed = z.object({ token: z.string().min(1).max(128) }).safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Enlace de baja inválido" }, { status: 400 });
  const id = verifyUnsubscribeToken(parsed.data.token);
  if (!id) return Response.json({ error: "El enlace de baja no es válido" }, { status: 400 });
  const [subscription] = await db.update(newsletterSubscriptions)
    .set({ active: false })
    .where(eq(newsletterSubscriptions.id, id))
    .returning({ id: newsletterSubscriptions.id });
  if (!subscription) return Response.json({ error: "No encontramos esa suscripción" }, { status: 404 });
  return Response.json({ ok: true });
}
