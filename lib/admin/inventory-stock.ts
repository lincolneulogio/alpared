import { orderBy } from "es-toolkit";

export interface StockVariant {
  id: string;
  name: string;
  stock: number;
  isActive: boolean;
}

export interface StockProduct {
  id: string;
  name: string;
  stock: number;
  variants: StockVariant[];
}

export interface LowStockLine {
  id: string;
  name: string;
  stock: number;
}

/** Stock vendible: suma de variantes activas o, si no hay, el del producto. */
export function sellableStock(product: StockProduct): number {
  const active = product.variants.filter((variant) => variant.isActive);
  if (active.length === 0) return product.stock;
  return active.reduce((total, variant) => total + variant.stock, 0);
}

/** Líneas (producto o variante activa) en o bajo el mínimo, las más críticas primero. */
export function lowStockLines(products: StockProduct[], minStock: number): LowStockLine[] {
  const lines = products.flatMap((product) => {
    const activeVariants = product.variants.filter((variant) => variant.isActive);
    if (activeVariants.length > 0) {
      return activeVariants
        .filter((variant) => variant.stock <= minStock)
        .map((variant) => ({ id: variant.id, name: `${product.name} · ${variant.name}`, stock: variant.stock }));
    }
    return product.stock <= minStock ? [{ id: product.id, name: product.name, stock: product.stock }] : [];
  });
  /* orderBy (es-toolkit): muestra primero los más críticos */
  return orderBy(lines, [(line) => line.stock], ["asc"]);
}
