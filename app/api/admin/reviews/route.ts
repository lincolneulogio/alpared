import { desc, eq } from "drizzle-orm";
import { ulid } from "ulid";
import { z } from "zod";

import { getSiteStaffSession } from "@/lib/admin/server-auth";
import { anonymizeName } from "@/lib/catalog/reviews";
import { db } from "@/lib/db";
import { auditLog } from "@/lib/db/schema/audit";
import { user } from "@/lib/db/schema/auth";
import { productReviews, products } from "@/lib/db/schema/catalog";
import { siteConfig } from "@/lib/db/schema/site";
import { getSiteSnapshot } from "@/lib/site/queries";
import type { Testimonial } from "@/lib/site/types";
import { invalidInput } from "@/lib/validations/errors";

const MAX_TESTIMONIALS = 20;
const testimonialIdFor = (reviewId: string) => `review-${reviewId}`;

const updateInput = z.object({
  id: z.string().trim().min(1).max(128),
  isVisible: z.boolean().optional(),
  reply: z.string().trim().max(2000).nullable().optional(),
}).strict().refine((input) => input.isVisible !== undefined || input.reply !== undefined, {
  message: "No hay cambios para guardar",
});

const promoteInput = z.object({ id: z.string().trim().min(1).max(128) }).strict();

export async function GET() {
  const { error } = await getSiteStaffSession({ permission: ["site.reviews.view", "site.reviews.update"] });
  if (error) return error;

  const [rows, snapshot] = await Promise.all([
    db.select({
      id: productReviews.id,
      rating: productReviews.rating,
      comment: productReviews.comment,
      isVisible: productReviews.isVisible,
      reply: productReviews.adminReply,
      repliedAt: productReviews.adminRepliedAt,
      createdAt: productReviews.createdAt,
      productName: products.name,
      productSlug: products.slug,
      customerName: user.name,
      customerEmail: user.email,
    })
      .from(productReviews)
      .innerJoin(products, eq(productReviews.productId, products.id))
      .innerJoin(user, eq(productReviews.userId, user.id))
      .orderBy(desc(productReviews.createdAt))
      .limit(500),
    getSiteSnapshot(),
  ]);

  const promotedIds = new Set(snapshot.content.testimonials.map(({ id }) => id));
  return Response.json(
    rows.map((row) => ({ ...row, promoted: promotedIds.has(testimonialIdFor(row.id)) })),
    { headers: { "Cache-Control": "no-store" } },
  );
}

export async function PATCH(request: Request) {
  const { session, error } = await getSiteStaffSession({ permission: "site.reviews.update" });
  if (error) return error;
  const parsed = updateInput.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return invalidInput(parsed.error);

  const { id, isVisible, reply } = parsed.data;
  const replyText = reply === undefined ? undefined : reply || null;

  const updated = await db.transaction(async (tx) => {
    const [row] = await tx.update(productReviews)
      .set({
        ...(isVisible !== undefined ? { isVisible } : {}),
        ...(replyText !== undefined ? { adminReply: replyText, adminRepliedAt: replyText ? new Date() : null } : {}),
      })
      .where(eq(productReviews.id, id))
      .returning({ id: productReviews.id, productId: productReviews.productId });
    if (!row) return null;

    const [product] = await tx.select({ name: products.name }).from(products).where(eq(products.id, row.productId)).limit(1);
    const target = `la valoración de ${product?.name ?? "un artículo"}`;
    const action = isVisible !== undefined
      ? `${isVisible ? "Publicó" : "Ocultó"} ${target}`
      : replyText ? `Respondió ${target}` : `Eliminó la respuesta de ${target}`;
    await tx.insert(auditLog).values({ id: ulid(), actorId: session.user.id, actorName: session.user.name, action, module: "Valoraciones" });
    return row;
  });

  if (!updated) return Response.json({ error: "Valoración no encontrada" }, { status: 404 });
  return Response.json({ ok: true });
}

/** Convierte una valoración verificada en testimonio de la página de inicio. */
export async function POST(request: Request) {
  const { session, error } = await getSiteStaffSession({ permission: "site.reviews.update" });
  if (error) return error;
  const parsed = promoteInput.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return invalidInput(parsed.error);

  const [review] = await db.select({
    id: productReviews.id,
    rating: productReviews.rating,
    comment: productReviews.comment,
    isVisible: productReviews.isVisible,
    customerName: user.name,
    productName: products.name,
  })
    .from(productReviews)
    .innerJoin(user, eq(productReviews.userId, user.id))
    .innerJoin(products, eq(productReviews.productId, products.id))
    .where(eq(productReviews.id, parsed.data.id))
    .limit(1);
  if (!review) return Response.json({ error: "Valoración no encontrada" }, { status: 404 });
  if (!review.isVisible) return Response.json({ error: "Publica la valoración antes de usarla como testimonio." }, { status: 400 });

  const snapshot = await getSiteSnapshot();
  const testimonialId = testimonialIdFor(review.id);
  if (snapshot.content.testimonials.some(({ id }) => id === testimonialId)) {
    return Response.json({ error: "Esta valoración ya es un testimonio." }, { status: 409 });
  }
  if (snapshot.content.testimonials.length >= MAX_TESTIMONIALS) {
    return Response.json({ error: `Ya tienes ${MAX_TESTIMONIALS} testimonios. Elimina alguno en Contenido web para agregar otro.` }, { status: 409 });
  }

  const testimonial: Testimonial = {
    id: testimonialId,
    contactName: anonymizeName(review.customerName),
    quote: review.comment.slice(0, 1000),
    rating: review.rating,
    role: "Cliente verificado",
    companyName: "",
    companyLogo: "",
    country: "",
    active: true,
  };
  const content = { ...snapshot.content, testimonials: [...snapshot.content.testimonials, testimonial] };

  await db.transaction(async (tx) => {
    await tx.insert(siteConfig).values({ id: "default", settings: snapshot.settings, content })
      .onConflictDoUpdate({ target: siteConfig.id, set: { content } });
    await tx.insert(auditLog).values({
      id: ulid(),
      actorId: session.user.id,
      actorName: session.user.name,
      action: `Publicó como testimonio la valoración de ${review.productName}`,
      module: "Valoraciones",
    });
  });

  return Response.json(testimonial, { status: 201 });
}
