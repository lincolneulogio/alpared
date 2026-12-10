import { eq } from "drizzle-orm";
import { ulid } from "ulid";
import { NextResponse } from "next/server";

import { requireSiteStaff } from "@/lib/admin/server-auth";
import { isUniqueViolation } from "@/lib/admin/db-errors";
import { PRICE_BELOW_COST_ERROR, productInput } from "@/lib/admin/catalog/product-schemas";
import {
  buildProductUpdate,
  categoryExists,
  isPriceAtOrBelowCost,
  listProductsWithRelations,
  makeSlug,
  notifyProductPublished,
  toCents,
} from "@/lib/admin/catalog/products";
import { deleteProduct } from "@/lib/admin/catalog/delete-product";
import { db } from "@/lib/db";
import { products } from "@/lib/db/schema/catalog";
import { logger } from "@/lib/logger";
import { onlyProvided } from "@/lib/validations/partial-update";
import { invalidInput } from "@/lib/validations/errors";

const VIEW_ACCESS = { permission: ["catalog.products.view", "catalog.products.create", "catalog.products.update", "catalog.products.delete"] } as const;
const CATEGORY_NOT_FOUND = { error: "La categoría seleccionada no existe" };
const PRODUCT_NOT_FOUND = { error: "Artículo no encontrado" };

export async function GET() {
  const authError = await requireSiteStaff(VIEW_ACCESS);
  if (authError) return authError;
  try {
    return NextResponse.json(await listProductsWithRelations());
  } catch (error) {
    logger.error(error instanceof Error ? error.message : String(error));
    return NextResponse.json(
      // El detalle queda en el log del servidor; al cliente solo un mensaje genérico.
      { error: "Error al cargar el catálogo" },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  const authError = await requireSiteStaff({ permission: "catalog.products.create" });
  if (authError) return authError;
  const parsed = productInput.safeParse(await request.json().catch(() => null));
  if (!parsed.success)
    return invalidInput(parsed.error);
  const input = parsed.data;
  const priceCents = Math.round(input.price * 100);
  const costPriceCents = toCents(input.costPrice);
  if (isPriceAtOrBelowCost(priceCents, costPriceCents))
    return NextResponse.json({ error: PRICE_BELOW_COST_ERROR }, { status: 400 });
  if (!(await categoryExists(input.categoryId)))
    return NextResponse.json(CATEGORY_NOT_FOUND, { status: 400 });
  const imageGallery = input.imageGallery ?? [input.imageSrc];
  try {
    const [created] = await db
      .insert(products)
      .values({
        id: input.id?.trim() || ulid().toLowerCase(),
        name: input.name,
        slug: makeSlug(input.name),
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
    if (created.isActive)
      await notifyProductPublished(created, "No se pudieron notificar las novedades del nuevo artículo");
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
  const authError = await requireSiteStaff({ permission: "catalog.products.update" });
  if (authError) return authError;
  const body = await request.json().catch(() => null);
  const id = typeof body?.id === "string" ? body.id : "";
  const parsed = productInput.omit({ id: true }).partial().safeParse(body);
  const input = parsed.success ? onlyProvided(parsed.data, body) : {};
  if (!parsed.success) return invalidInput(parsed.error);
  if (!id || !parsed.success || Object.keys(input).length === 0) {
    return NextResponse.json(
      { error: "Datos de actualización inválidos" },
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
  if (!existing) return NextResponse.json(PRODUCT_NOT_FOUND, { status: 404 });
  const nextPriceCents =
    input.price !== undefined ? Math.round(input.price * 100) : existing.priceCents;
  const nextCostPriceCents =
    input.costPrice !== undefined ? toCents(input.costPrice) : existing.costPriceCents;
  if (isPriceAtOrBelowCost(nextPriceCents, nextCostPriceCents))
    return NextResponse.json({ error: PRICE_BELOW_COST_ERROR }, { status: 400 });
  if (input.categoryId && !(await categoryExists(input.categoryId)))
    return NextResponse.json(CATEGORY_NOT_FOUND, { status: 400 });
  try {
    const [updated] = await db
      .update(products)
      .set(buildProductUpdate(input, nextPriceCents, nextCostPriceCents))
      .where(eq(products.id, id))
      .returning();
    if (!updated) return NextResponse.json(PRODUCT_NOT_FOUND, { status: 404 });
    if (!existing.isActive && updated.isActive)
      await notifyProductPublished(updated, "No se pudieron notificar las novedades del artículo actualizado");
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
  const authError = await requireSiteStaff({ permission: "catalog.products.delete" });
  if (authError) return authError;
  const body = await request.json().catch(() => null);
  if (typeof body?.id !== "string" || !body.id)
    return NextResponse.json(
      { error: "Falta el identificador" },
      { status: 400 },
    );
  const result = await deleteProduct(body.id);
  if (result === "not-found") return NextResponse.json(PRODUCT_NOT_FOUND, { status: 404 });
  if (result === "has-orders") {
    return NextResponse.json(
      { error: "Este artículo ya tiene pedidos registrados. Desactívalo para retirarlo de la tienda." },
      { status: 409 },
    );
  }
  return NextResponse.json({ ok: true });
}
