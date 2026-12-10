import "server-only";

import { and, asc, eq, inArray } from "drizzle-orm";

import type { CatalogProduct, CatalogVariant, CatalogCertificate } from "@/components/catalog/data";
import { db } from "@/lib/db";
import { categories, productVariants, products, productCertificates } from "@/lib/db/schema/catalog";
import { suppliers } from "@/lib/db/schema/suppliers";
import { regionFromLocation, specificationValue } from "@/lib/catalog/storefront-attributes";
import type { StorefrontCategory } from "@/lib/site/types";
import { formatPEN, solesFromCents } from "@/lib/currency";

function toCatalogProduct(
  product: typeof products.$inferSelect,
  category: typeof categories.$inferSelect,
  variants: CatalogVariant[] = [],
  certificates: CatalogCertificate[] = [],
  originRegion: string | null = null,
): CatalogProduct {
  const priceValue = solesFromCents(product.priceCents);
  const stock = variants.length > 0 ? variants.reduce((sum, variant) => sum + variant.stock, 0) : product.stock;

  return {
    id: product.id,
    slug: product.slug,
    name: product.name,
    description: product.description,
    highlights: product.highlights,
    specifications: product.specifications,
    category: category.slug,
    categoryLabel: category.name,
    price: formatPEN(priceValue),
    priceValue,
    stock,
    minOrderQuantity: product.minOrderQuantity,
    unit: product.unit ?? undefined,
    availability: product.availability,
    availabilityLabel: product.availability === "disponible" ? "Disponible" : "Bajo pedido",
    type: product.type,
    imageSrc: product.imageSrc,
    imageGallery: product.imageGallery.length > 0 ? product.imageGallery : [product.imageSrc],
    href: `/catalogo/${product.slug}`,
    variants,
    certificates,
    species: specificationValue(product.specifications, "Especie") ?? undefined,
    breed: specificationValue(product.specifications, "Raza") ?? undefined,
    originRegion: originRegion ?? undefined,
  };
}

/** Región de cada proveedor; su nombre y contacto no salen del servidor. */
async function regionsFor(supplierIds: string[]): Promise<Map<string, string>> {
  const regions = new Map<string, string>();
  if (supplierIds.length === 0) return regions;
  const rows = await db
    .select({ id: suppliers.id, location: suppliers.location })
    .from(suppliers)
    .where(inArray(suppliers.id, supplierIds));
  for (const row of rows) {
    const region = regionFromLocation(row.location);
    if (region) regions.set(row.id, region);
  }
  return regions;
}

async function variantsFor(productIds: string[]): Promise<Map<string, CatalogVariant[]>> {
  const grouped = new Map<string, CatalogVariant[]>();
  if (productIds.length === 0) return grouped;
  const rows = await db
    .select()
    .from(productVariants)
    .where(and(inArray(productVariants.productId, productIds), eq(productVariants.isActive, true)))
    .orderBy(asc(productVariants.name));
  for (const row of rows) {
    const priceValue = solesFromCents(row.priceCents ?? 0);
    const list = grouped.get(row.productId) ?? [];
    list.push({
      id: row.id,
      sku: row.sku,
      name: row.name,
      price: row.priceCents === null ? "" : formatPEN(priceValue),
      priceValue: row.priceCents === null ? 0 : priceValue,
      stock: row.stock,
      imageUrl: row.imageUrl ?? undefined,
    });
    grouped.set(row.productId, list);
  }
  return grouped;
}

async function certificatesFor(productIds: string[]): Promise<Map<string, CatalogCertificate[]>> {
  const grouped = new Map<string, CatalogCertificate[]>();
  if (productIds.length === 0) return grouped;
  const rows = await db
    .select()
    .from(productCertificates)
    .where(inArray(productCertificates.productId, productIds))
    .orderBy(asc(productCertificates.name));
  for (const row of rows) {
    const list = grouped.get(row.productId) ?? [];
    list.push({
      id: row.id,
      name: row.name,
      type: row.type,
      url: row.url,
    });
    grouped.set(row.productId, list);
  }
  return grouped;
}

async function mapRows(rows: { product: typeof products.$inferSelect; category: typeof categories.$inferSelect }[]) {
  const productIds = rows.map((row) => row.product.id);
  const supplierIds = [...new Set(rows.flatMap((row) => (row.product.supplierId ? [row.product.supplierId] : [])))];
  const [variants, certificates, regions] = await Promise.all([
    variantsFor(productIds),
    certificatesFor(productIds),
    regionsFor(supplierIds),
  ]);
  return rows.map(({ product, category }) =>
    toCatalogProduct(
      product,
      category,
      variants.get(product.id) ?? [],
      certificates.get(product.id) ?? [],
      product.supplierId ? (regions.get(product.supplierId) ?? null) : null,
    ),
  );
}

export async function getActiveCatalogCategoriesBySlugs(slugs: string[]): Promise<StorefrontCategory[]> {
  if (slugs.length === 0) return [];

  return db
    .select({
      id: categories.id,
      name: categories.name,
      slug: categories.slug,
      description: categories.description,
      imageSrc: categories.imageSrc,
      sortOrder: categories.sortOrder,
    })
    .from(categories)
    .where(and(eq(categories.isActive, true), inArray(categories.slug, slugs)))
    .orderBy(asc(categories.sortOrder), asc(categories.name));
}

export async function getActiveCatalogProducts(): Promise<CatalogProduct[]> {
  const rows = await db
    .select({ product: products, category: categories })
    .from(products)
    .innerJoin(categories, eq(products.categoryId, categories.id))
    .where(and(eq(products.isActive, true), eq(categories.isActive, true)))
    .orderBy(asc(products.sortOrder), asc(products.name));

  return mapRows(rows);
}

export async function getActiveCatalogProductsByCategories(categorySlugs: string[]): Promise<CatalogProduct[]> {
  if (categorySlugs.length === 0) return [];

  const rows = await db
    .select({ product: products, category: categories })
    .from(products)
    .innerJoin(categories, eq(products.categoryId, categories.id))
    .where(
      and(
        eq(products.isActive, true),
        eq(categories.isActive, true),
        inArray(categories.slug, categorySlugs),
      ),
    )
    .orderBy(asc(products.sortOrder), asc(products.name));

  return mapRows(rows);
}

export async function getActiveCatalogProductsByIds(ids: string[]): Promise<CatalogProduct[]> {
  if (ids.length === 0) return [];

  const rows = await db
    .select({ product: products, category: categories })
    .from(products)
    .innerJoin(categories, eq(products.categoryId, categories.id))
    .where(
      and(
        inArray(products.id, ids),
        eq(products.isActive, true),
        eq(categories.isActive, true),
      ),
    )
    .orderBy(asc(products.sortOrder), asc(products.name));

  return mapRows(rows);
}

export async function getActiveCatalogProductBySlug(slug: string): Promise<CatalogProduct | undefined> {
  const [row] = await db
    .select({ product: products, category: categories })
    .from(products)
    .innerJoin(categories, eq(products.categoryId, categories.id))
    .where(
      and(
        eq(products.slug, slug),
        eq(products.isActive, true),
        eq(categories.isActive, true),
      ),
    )
    .limit(1);

  return row ? (await mapRows([row]))[0] : undefined;
}
