import { asc, eq } from "drizzle-orm";

import { db } from "@/lib/db";
import { categories, products } from "@/lib/db/schema/catalog";
import { suppliers } from "@/lib/db/schema/suppliers";
import { logger } from "@/lib/logger";
import { notifyUsersWithPreference } from "@/lib/notifications";
import type { ProductPatchInput } from "@/lib/admin/catalog/product-schemas";

export function makeSlug(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export { isPriceAtOrBelowCost, toCents } from "@/lib/catalog/pricing";

export async function categoryExists(categoryId: string): Promise<boolean> {
  const [category] = await db
    .select({ id: categories.id })
    .from(categories)
    .where(eq(categories.id, categoryId))
    .limit(1);
  return Boolean(category);
}

export async function listProductsWithRelations() {
  const rows = await db
    .select({ product: products, category: categories })
    .from(products)
    .innerJoin(categories, eq(products.categoryId, categories.id))
    .orderBy(asc(products.sortOrder), asc(products.name));

  const supplierNames = new Map<string, string>();
  if (rows.some((row) => row.product.supplierId)) {
    const supplierRows = await db.select().from(suppliers);
    supplierRows.forEach((supplier) => supplierNames.set(supplier.id, supplier.name));
  }

  return rows.map(({ product, category }) => ({
    ...product,
    categoryName: category.name,
    categorySlug: category.slug,
    supplierName: (product.supplierId && supplierNames.get(product.supplierId)) ?? null,
  }));
}

/** Avisa a los clientes suscritos; un fallo se registra pero nunca interrumpe la respuesta. */
export async function notifyProductPublished(
  product: { id: string; name: string; slug: string },
  failureMessage: string,
): Promise<void> {
  try {
    await notifyUsersWithPreference({
      preference: "nuevos",
      type: "novedades",
      title: "Novedad en el catálogo",
      text: `${product.name} ya está disponible en la tienda.`,
      href: `/catalogo/${product.slug}`,
    });
  } catch (cause) {
    logger.error(failureMessage, {
      productId: product.id,
      cause: cause instanceof Error ? cause.message : "error",
    });
  }
}

export function buildProductUpdate(
  input: ProductPatchInput,
  nextPriceCents: number,
  nextCostPriceCents: number | null,
) {
  return {
    ...(input.name !== undefined ? { name: input.name, slug: makeSlug(input.name) } : {}),
    ...(input.description !== undefined ? { description: input.description } : {}),
    ...(input.highlights !== undefined ? { highlights: input.highlights } : {}),
    ...(input.specifications !== undefined ? { specifications: input.specifications } : {}),
    ...(input.categoryId !== undefined ? { categoryId: input.categoryId } : {}),
    ...(input.supplierId !== undefined ? { supplierId: input.supplierId || null } : {}),
    ...(input.price !== undefined ? { priceCents: nextPriceCents } : {}),
    ...(input.costPrice !== undefined ? { costPriceCents: nextCostPriceCents } : {}),
    ...(input.unit !== undefined ? { unit: input.unit || null } : {}),
    ...(input.minOrderQuantity !== undefined ? { minOrderQuantity: input.minOrderQuantity } : {}),
    ...(input.availability !== undefined ? { availability: input.availability } : {}),
    ...(input.type !== undefined ? { type: input.type } : {}),
    ...(input.imageGallery !== undefined
      ? { imageSrc: input.imageGallery[0]!, imageGallery: input.imageGallery }
      : input.imageSrc !== undefined
        ? { imageSrc: input.imageSrc, imageGallery: [input.imageSrc] }
        : {}),
    ...(input.sortOrder !== undefined ? { sortOrder: input.sortOrder } : {}),
    ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
  };
}
