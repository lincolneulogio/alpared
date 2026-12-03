import { and, asc, eq } from "drizzle-orm";
import { ulid } from "ulid";
import { z } from "zod";

import { getSiteStaffSession, requireSiteStaff } from "@/app/api/admin/site/auth";
import { db } from "@/lib/db";
import { productVariants, products } from "@/lib/db/schema/catalog";
import { inventoryMovements } from "@/lib/db/schema/inventory";

const variantInput = z.object({
  sku: z.string().trim().min(1).max(64),
  name: z.string().trim().min(1).max(120),
  priceCents: z.number().int().positive(),
  stock: z.number().int().min(0).max(100_000),
}).strict();

const variantPatch = z.object({
  variantId: z.string().trim().min(1).max(128),
  sku: z.string().trim().min(1).max(64).optional(),
  name: z.string().trim().min(1).max(120).optional(),
  priceCents: z.number().int().positive().nullable().optional(),
  isActive: z.boolean().optional(),
}).strict().refine(
  (value) => value.sku !== undefined || value.name !== undefined || value.priceCents !== undefined || value.isActive !== undefined,
  { message: "Nada que actualizar" },
);

function isUniqueViolation(error: unknown): boolean {
  return typeof error === "object" && error !== null && "code" in error && error.code === "23505";
}

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const error = await requireSiteStaff({ module: "products" });
  if (error) return error;
  const { id } = await params;
  const rows = await db.select().from(productVariants)
    .where(eq(productVariants.productId, id))
    .orderBy(asc(productVariants.name));
  return Response.json(rows);
}

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { session, error } = await getSiteStaffSession({ module: "products" });
  if (error) return error;
  if (!session) return Response.json({ error: "No autorizado" }, { status: 401 });
  const { id } = await params;
  const parsed = variantInput.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Variante inválida. Revisa código, nombre, precio y stock." }, { status: 400 });

  const [product] = await db.select({ id: products.id, name: products.name }).from(products).where(eq(products.id, id)).limit(1);
  if (!product) return Response.json({ error: "Artículo no encontrado" }, { status: 404 });

  try {
    const created = await db.transaction(async (tx) => {
      const [variant] = await tx.insert(productVariants).values({
        id: ulid(),
        productId: id,
        sku: parsed.data.sku,
        name: parsed.data.name,
        priceCents: parsed.data.priceCents,
        stock: parsed.data.stock,
      }).returning();
      if (!variant) throw new Error("No se pudo crear la variante");
      if (variant.stock > 0) {
        await tx.insert(inventoryMovements).values({
          id: ulid(),
          productId: id,
          variantId: variant.id,
          productName: `${product.name} · ${variant.name}`,
          orderId: null,
          type: "entrada",
          quantity: variant.stock,
          reason: "Stock inicial de la variante",
          createdBy: session.user.name || session.user.email,
          createdAt: new Date(),
        });
      }
      return variant;
    });
    return Response.json(created, { status: 201 });
  } catch (cause) {
    if (isUniqueViolation(cause)) return Response.json({ error: "Ya existe una variante con ese código." }, { status: 409 });
    throw cause;
  }
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const error = await requireSiteStaff({ module: "products" });
  if (error) return error;
  const { id } = await params;
  const parsed = variantPatch.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "No se pudo actualizar la variante." }, { status: 400 });

  const { variantId, ...changes } = parsed.data;
  try {
    const [updated] = await db.update(productVariants)
      .set(changes)
      .where(and(eq(productVariants.id, variantId), eq(productVariants.productId, id)))
      .returning();
    if (!updated) return Response.json({ error: "Variante no encontrada" }, { status: 404 });
    return Response.json(updated);
  } catch (cause) {
    if (isUniqueViolation(cause)) return Response.json({ error: "Ya existe una variante con ese código." }, { status: 409 });
    throw cause;
  }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const error = await requireSiteStaff({ module: "products" });
  if (error) return error;
  const { id } = await params;
  const variantId = new URL(request.url).searchParams.get("variantId");
  if (!variantId) return Response.json({ error: "Falta la variante" }, { status: 400 });
  const [updated] = await db.update(productVariants)
    .set({ isActive: false })
    .where(and(eq(productVariants.id, variantId), eq(productVariants.productId, id)))
    .returning({ id: productVariants.id });
  if (!updated) return Response.json({ error: "Variante no encontrada" }, { status: 404 });
  return Response.json({ ok: true });
}
