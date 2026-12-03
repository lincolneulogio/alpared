import { asc, eq } from "drizzle-orm";
import { ulid } from "ulid";
import { NextResponse } from "next/server";
import { z } from "zod";

import { requireSiteStaff as checkStaffAccess } from "@/app/api/admin/site/auth";
import { db } from "@/lib/db";
import { categories, products } from "@/lib/db/schema/catalog";
import { suppliers } from "@/lib/db/schema/suppliers";
import { notifyUsersWithPreference } from "@/lib/notifications";
import { isSafeImageSource } from "@/lib/site/image-source";
import { logger } from "@/lib/logger";
import { onlyProvided } from "@/lib/validations/partial-update";
import { SELLABLE_PRODUCT_TYPES } from "@/lib/catalog/product-types";

const productInput = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(1).max(160),
  description: z.string().trim().min(1).max(5000),
  highlights: z.array(z.string().trim().min(1).max(200)).max(12),
  specifications: z
    .array(
      z
        .object({
          label: z.string().trim().min(1).max(100),
          value: z.string().trim().min(1).max(500),
        })
        .strict(),
    )
    .max(24),
  categoryId: z.string().min(1),
  supplierId: z.string().min(1).nullable().optional(),
  price: z.number().finite().min(0).max(2_000_000),
  costPrice: z.number().finite().min(0).max(2_000_000).nullable().optional(),
  unit: z.string().trim().max(40).nullable().optional(),
  minOrderQuantity: z.number().int().min(1).max(10_000).optional(),
  availability: z.enum(["disponible", "bajo-pedido"]),
  type: z.enum(SELLABLE_PRODUCT_TYPES, { message: "AlpaRed solo vende ovinos y camélidos: elige un tipo vigente." }),
  imageSrc: z.string().trim().min(1).max(1000).refine(isSafeImageSource),
  imageGallery: z
    .array(z.string().trim().min(1).max(1000).refine(isSafeImageSource))
    .min(1)
    .max(8)
    .optional(),
  sortOrder: z.number().int().min(0).default(0),
  isActive: z.boolean().default(true),
});

const PRICE_BELOW_COST_ERROR =
  "El precio de venta al público debe ser mayor que el precio de compra al proveedor.";

function toCents(value: number | null | undefined) {
  return value ? Math.round(value * 100) : null;
}

function isPriceAtOrBelowCost(priceCents: number, costPriceCents: number | null) {
  return costPriceCents !== null && priceCents <= costPriceCents;
}

async function requireSiteStaff() {
  return checkStaffAccess({ module: "products" });
}

function makeSlug(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export async function GET() {
  const authError = await requireSiteStaff();
  if (authError) return authError;
  try {
    const rows = await db
      .select({ product: products, category: categories })
      .from(products)
      .innerJoin(categories, eq(products.categoryId, categories.id))
      .orderBy(asc(products.sortOrder), asc(products.name));

    const supplierMap = new Map();
    if (rows.some(r => r.product.supplierId)) {
      const supplierRows = await db.select().from(suppliers);
      supplierRows.forEach(s => supplierMap.set(s.id, s));
    }

    return NextResponse.json(
      rows.map(({ product, category }) => ({
        ...product,
        categoryName: category.name,
        categorySlug: category.slug,
        supplierName: supplierMap.get(product.supplierId)?.name ?? null,
      })),
    );
  } catch (error) {
    logger.error(error instanceof Error ? error.message : String(error));
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Error al cargar el catálogo" },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  const authError = await requireSiteStaff();
  if (authError) return authError;
  const parsed = productInput.safeParse(await request.json().catch(() => null));
  if (!parsed.success)
    return NextResponse.json(
      { error: "Datos del artículo inválidos", details: parsed.error.flatten() },
      { status: 400 },
    );
  const input = parsed.data;
  const priceCents = Math.round(input.price * 100);
  const costPriceCents = toCents(input.costPrice);
  if (isPriceAtOrBelowCost(priceCents, costPriceCents))
    return NextResponse.json({ error: PRICE_BELOW_COST_ERROR }, { status: 400 });
  const [category] = await db
    .select({ id: categories.id })
    .from(categories)
    .where(eq(categories.id, input.categoryId))
    .limit(1);
  if (!category)
    return NextResponse.json(
      { error: "La categoría seleccionada no existe" },
      { status: 400 },
    );
  const id = input.id?.trim() || ulid().toLowerCase();
  const slug = makeSlug(input.name);
  const imageGallery = input.imageGallery ?? [input.imageSrc];
  try {
    const [created] = await db
      .insert(products)
      .values({
        id,
        name: input.name,
        slug,
        description: input.description,
        categoryId: input.categoryId,
        supplierId: input.supplierId || null,
        priceCents,
        costPriceCents,
        unit: input.unit || null,
        minOrderQuantity: input.minOrderQuantity ?? 1,
        availability: input.availability,
        type: input.type,
        imageSrc: imageGallery[0] ?? input.imageSrc,
        imageGallery,
        highlights: input.highlights,
        specifications: input.specifications,
        sortOrder: input.sortOrder,
        isActive: input.isActive,
      })
      .returning();
    if (created.isActive) {
      try {
        await notifyUsersWithPreference({
          preference: "nuevos",
          type: "novedades",
          title: "Novedad en el catálogo",
          text: `${created.name} ya está disponible en la tienda.`,
          href: `/catalogo/${created.slug}`,
        });
      } catch (cause) {
        logger.error(
          "No se pudieron notificar las novedades del nuevo artículo",
          {
            productId: created.id,
            cause: cause instanceof Error ? cause.message : "error",
          },
        );
      }
    }
    return NextResponse.json(created, { status: 201 });
  } catch (error) {
    if (isUniqueViolation(error))
      return NextResponse.json(
        { error: "Ya existe un artículo con ese código o nombre" },
        { status: 409 },
      );
    throw error;
  }
}

export async function PATCH(request: Request) {
  const authError = await requireSiteStaff();
  if (authError) return authError;
  const body = await request.json().catch(() => null);
  const id = typeof body?.id === "string" ? body.id : "";
  const parsed = productInput.omit({ id: true }).partial().safeParse(body);
  const input = parsed.success ? onlyProvided(parsed.data, body) : {};
  if (!id || !parsed.success || Object.keys(input).length === 0) {
    return NextResponse.json(
      { error: "Datos de actualización inválidos", details: parsed.success ? undefined : parsed.error.flatten() },
      { status: 400 },
    );
  }
  const [existing] = await db
    .select({
      isActive: products.isActive,
      priceCents: products.priceCents,
      costPriceCents: products.costPriceCents,
    })
    .from(products)
    .where(eq(products.id, id))
    .limit(1);
  if (!existing)
    return NextResponse.json(
      { error: "Artículo no encontrado" },
      { status: 404 },
    );
  const nextPriceCents =
    input.price !== undefined ? Math.round(input.price * 100) : existing.priceCents;
  const nextCostPriceCents =
    input.costPrice !== undefined ? toCents(input.costPrice) : existing.costPriceCents;
  if (isPriceAtOrBelowCost(nextPriceCents, nextCostPriceCents))
    return NextResponse.json({ error: PRICE_BELOW_COST_ERROR }, { status: 400 });
  if (input.categoryId) {
    const [category] = await db
      .select({ id: categories.id })
      .from(categories)
      .where(eq(categories.id, input.categoryId))
      .limit(1);
    if (!category)
      return NextResponse.json(
        { error: "La categoría seleccionada no existe" },
        { status: 400 },
      );
  }
  const update = {
    ...(input.name !== undefined
      ? { name: input.name, slug: makeSlug(input.name) }
      : {}),
    ...(input.description !== undefined
      ? { description: input.description }
      : {}),
    ...(input.highlights !== undefined ? { highlights: input.highlights } : {}),
    ...(input.specifications !== undefined
      ? { specifications: input.specifications }
      : {}),
    ...(input.categoryId !== undefined ? { categoryId: input.categoryId } : {}),
    ...(input.supplierId !== undefined ? { supplierId: input.supplierId || null } : {}),
    ...(input.price !== undefined ? { priceCents: nextPriceCents } : {}),
    ...(input.costPrice !== undefined ? { costPriceCents: nextCostPriceCents } : {}),
    ...(input.unit !== undefined ? { unit: input.unit || null } : {}),
    ...(input.minOrderQuantity !== undefined ? { minOrderQuantity: input.minOrderQuantity } : {}),
    ...(input.availability !== undefined
      ? { availability: input.availability }
      : {}),
    ...(input.type !== undefined ? { type: input.type } : {}),
    ...(input.imageGallery !== undefined
      ? { imageSrc: input.imageGallery[0]!, imageGallery: input.imageGallery }
      : input.imageSrc !== undefined
        ? { imageSrc: input.imageSrc, imageGallery: [input.imageSrc] }
        : {}),
    ...(input.sortOrder !== undefined ? { sortOrder: input.sortOrder } : {}),
    ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
  };
  try {
    const [updated] = await db
      .update(products)
      .set(update)
      .where(eq(products.id, id))
      .returning();
    if (!updated)
      return NextResponse.json(
        { error: "Artículo no encontrado" },
        { status: 404 },
      );
    if (!existing.isActive && updated.isActive) {
      try {
        await notifyUsersWithPreference({
          preference: "nuevos",
          type: "novedades",
          title: "Novedad en el catálogo",
          text: `${updated.name} ya está disponible en la tienda.`,
          href: `/catalogo/${updated.slug}`,
        });
      } catch (cause) {
        logger.error(
          "No se pudieron notificar las novedades del artículo actualizado",
          {
            productId: updated.id,
            cause: cause instanceof Error ? cause.message : "error",
          },
        );
      }
    }
    return NextResponse.json(updated);
  } catch (error) {
    if (isUniqueViolation(error))
      return NextResponse.json(
        { error: "Ya existe un artículo con ese nombre" },
        { status: 409 },
      );
    throw error;
  }
}

export async function DELETE(request: Request) {
  const authError = await requireSiteStaff();
  if (authError) return authError;
  const body = await request.json().catch(() => null);
  if (typeof body?.id !== "string" || !body.id)
    return NextResponse.json(
      { error: "Falta el identificador" },
      { status: 400 },
    );
  const [deleted] = await db
    .delete(products)
    .where(eq(products.id, body.id))
    .returning({ id: products.id });
  return deleted
    ? NextResponse.json({ ok: true })
    : NextResponse.json({ error: "Artículo no encontrado" }, { status: 404 });
}

function isUniqueViolation(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === "23505"
  );
}
