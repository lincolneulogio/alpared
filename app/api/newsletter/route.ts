import { ulid } from "ulid";

import { db } from "@/lib/db";
import { newsletterSubscriptions } from "@/lib/db/schema/leads";
import { newsletterSubscriptionInput } from "@/lib/validations/leads";
import { logger } from "@/lib/logger";
import { invalidInput } from "@/lib/validations/errors";
import { RATE_LIMITS, enforceRateLimit } from "@/lib/rate-limit";

export async function POST(request: Request) {
  const limited = await enforceRateLimit(request, RATE_LIMITS.newsletter);
  if (limited) return limited;

  const parsed = newsletterSubscriptionInput.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return invalidInput(parsed.error);
  }

  try {
    await db.insert(newsletterSubscriptions)
      .values({ id: ulid(), email: parsed.data.email })
      .onConflictDoUpdate({ target: newsletterSubscriptions.email, set: { active: true } });
  } catch (error) {
    logger.error("No se pudo guardar la suscripción al newsletter", {
      cause: error instanceof Error ? error.message : "error",
    });
    return Response.json({ error: "No pudimos completar la suscripción. Inténtalo de nuevo." }, { status: 500 });
  }

  return Response.json({ ok: true });
}
