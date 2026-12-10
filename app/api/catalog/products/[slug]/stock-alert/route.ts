import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import { ulid } from "ulid";
import { z } from "zod";

import { auth } from "@/lib/auth";
import { isPurchasable } from "@/lib/catalog/stock-alerts";
import { db } from "@/lib/db";
import { products, stockAlerts } from "@/lib/db/schema/catalog";
import { RATE_LIMITS, enforceRateLimit } from "@/lib/rate-limit";
import { invalidInput } from "@/lib/validations/errors";

const input = z.object({ email: z.string().trim().toLowerCase().pipe(z.email().max(254)) }).strict();

/** Registra un aviso de reposición. Responde igual si ya existía, para no revelar quién lo pidió. */
export async function POST(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const limited = await enforceRateLimit(request, RATE_LIMITS.stockAlert);
  if (limited) return limited;
  const parsed = input.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return invalidInput(parsed.error);
  const { slug } = await params;

  const [product] = await db.select({
    id: products.id, isActive: products.isActive, availability: products.availability, stock: products.stock,
  }).from(products).where(eq(products.slug, slug)).limit(1);
  if (!product?.isActive) return Response.json({ error: "Artículo no encontrado." }, { status: 404 });
  if (isPurchasable(product)) return Response.json({ error: "Este artículo ya está disponible." }, { status: 409 });

  const session = await auth.api.getSession({ headers: await headers() }).catch(() => null);
  await db.insert(stockAlerts)
    .values({ id: ulid(), productId: product.id, email: parsed.data.email, userId: session?.user?.id ?? null })
    .onConflictDoNothing();
  return Response.json({ ok: true }, { status: 201 });
}
