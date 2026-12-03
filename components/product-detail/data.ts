import type { CatalogProduct } from "@/components/catalog/data";

/* ─── Resolución ─────────────────────────────────────────────── */

export function getRelatedProducts(
  product: CatalogProduct,
  products: CatalogProduct[] = [],
  count = 5,
): CatalogProduct[] {
  const sameCategory = products.filter((p) => p.id !== product.id && p.category === product.category);
  const others = products.filter((p) => p.id !== product.id && p.category !== product.category);
  return [...sameCategory, ...others].slice(0, count);
}

export function getCategoryHref(category: string): string {
  return `/catalogo?categoria=${encodeURIComponent(category)}`;
}


export function getQuantityLabel(product: CatalogProduct): string {
  const unit = product.unit?.replace(/^\/+/, "").trim();
  return unit ? `Cantidad (${unit})` : "Cantidad (unidades)";
}

/* ─── Contenido de tabs (varía por categoría) ────────────────── */
export function getHighlights(product: CatalogProduct): string[] {
  return product.highlights ?? [];
}

export function getLongDescription(product: CatalogProduct): string {
  return product.description;
}

export interface SpecRow {
  label: string;
  value: string;
}

export function getSpecs(product: CatalogProduct): SpecRow[] {
  return product.specifications ?? [];
}
