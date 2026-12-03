import { and, eq } from "drizzle-orm";
import { headers } from "next/headers";
import { ulid } from "ulid";
import { z } from "zod";

import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { categories, productReviews, products } from "@/lib/db/schema/catalog";
import { orderItems, orders } from "@/lib/db/schema/orders";
import { getProductReviewData } from "@/lib/catalog/reviews";
import { claimGuestOrdersForUser } from "@/lib/orders/claim-guest-orders";

const reviewInput = z.object({
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().min(10).max(2000),
}).strict();

async function findActiveProduct(slug: string) {
  const [product] = await db.select({ id: products.id })
    .from(products)
    .innerJoin(categories, eq(products.categoryId, categories.id))
    .where(and(
      eq(products.slug, slug),
      eq(products.isActive, true),
      eq(categories.isActive, true),
    ))
    .limit(1);
  return product;
}

export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const product = await findActiveProduct(slug);
  if (!product) return Response.json({ error: "Artículo no encontrado" }, { status: 404 });

  return Response.json(await getProductReviewData(product.id), {
    headers: { "Cache-Control": "no-store" },
  });
}

export async function POST(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const session = await auth.api.getSession({ headers: await headers() }).catch(() => null);
  if (!session) return Response.json({ error: "Inicia sesión para dejar una valoración." }, { status: 401 });

  const parsed = reviewInput.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return Response.json({ error: "La valoración debe tener de 1 a 5 estrellas y un comentario de 10 a 2000 caracteres." }, { status: 400 });
  }

  const { slug } = await params;
  const product = await findActiveProduct(slug);
  if (!product) return Response.json({ error: "Artículo no encontrado" }, { status: 404 });

  await claimGuestOrdersForUser(session.user.id);

  const [deliveredPurchase] = await db.select({ id: orderItems.id })
    .from(orderItems)
    .innerJoin(orders, eq(orderItems.orderId, orders.id))
    .where(and(
      eq(orderItems.productId, product.id),
      eq(orders.userId, session.user.id),
      eq(orders.status, "entregado"),
    ))
    .limit(1);

  if (!deliveredPurchase) {
    return Response.json({ error: "Solo puedes valorar un artículo de un pedido entregado. Si compraste como invitado, entra con el mismo correo del pedido." }, { status: 403 });
  }

  try {
    await db.insert(productReviews).values({
      id: ulid(),
      productId: product.id,
      userId: session.user.id,
      rating: parsed.data.rating,
      comment: parsed.data.comment,
    });
  } catch (error) {
    if (typeof error === "object" && error !== null && "code" in error && error.code === "23505") {
      return Response.json({ error: "Ya dejaste una valoración para este artículo." }, { status: 409 });
    }
    throw error;
  }

  return Response.json(await getProductReviewData(product.id), { status: 201, headers: { "Cache-Control": "no-store" } });
}
