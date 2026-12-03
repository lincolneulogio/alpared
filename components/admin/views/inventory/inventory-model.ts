import type { StockMovement } from "@/components/admin";
import type { StockProduct, StockVariant } from "@/lib/admin/inventory-stock";

export type MoveType = "entrada" | "salida" | "ajuste";

export interface InventoryVariant extends StockVariant {
  sku: string;
}

export interface InventoryProduct extends StockProduct {
  category: string;
  categoryLabel: string;
  variants: InventoryVariant[];
}

export interface InventoryData {
  products: (Omit<InventoryProduct, "variants"> & { variants?: InventoryVariant[] })[];
  onDemandCount: number;
  movements: StockMovement[];
  minStock: number;
}

export interface MovementPayload {
  productId: string;
  variantId?: string;
  type: MoveType;
  quantity: number;
  reason: string;
}

export interface MovementForm {
  targetKey: string;
  type: MoveType;
  qty: number;
  reason: string;
}

export interface StockLine {
  key: string;
  productId: string;
  variantId: string | null;
  name: string;
  detail: string | null;
  category: string;
  categoryLabel: string;
  stock: number;
  adjustable: boolean;
}

export function linesOf(product: InventoryProduct): StockLine[] {
  if (product.variants.length === 0) {
    return [{
      key: product.id,
      productId: product.id,
      variantId: null,
      name: product.name,
      detail: null,
      category: product.category,
      categoryLabel: product.categoryLabel,
      stock: product.stock,
      adjustable: true,
    }];
  }
  return product.variants.map((variant) => ({
    key: variant.id,
    productId: product.id,
    variantId: variant.id,
    name: product.name,
    detail: `${variant.name} · ${variant.sku}`,
    category: product.category,
    categoryLabel: product.categoryLabel,
    stock: variant.stock,
    adjustable: variant.isActive,
  }));
}

export function lineKey(productId: string, variantId: string | null): string {
  return variantId ? `${productId}\u0000${variantId}` : productId;
}

export function applyDelta(products: InventoryProduct[], productId: string, variantId: string | null, delta: number): InventoryProduct[] {
  return products.map((product) => {
    if (product.id !== productId) return product;
    if (!variantId) return { ...product, stock: Math.max(0, product.stock + delta) };
    return {
      ...product,
      variants: product.variants.map((variant) => variant.id === variantId
        ? { ...variant, stock: Math.max(0, variant.stock + delta) }
        : variant),
    };
  });
}

export type StockState = "OK" | "Bajo" | "Agotado" | "Inactiva";

export function stockState(line: StockLine, minStock: number): StockState {
  if (!line.adjustable) return "Inactiva";
  if (line.stock === 0) return "Agotado";
  return line.stock <= minStock ? "Bajo" : "OK";
}

/** Filtra por búsqueda y por categoría o filtro especial («bajo», «agotados», «todas»). */
export function filterLines(lines: StockLine[], query: string, cat: string, minStock: number): StockLine[] {
  const q = query.trim().toLowerCase();
  return lines.filter((line) => {
    if (cat === "bajo" && !(line.stock <= minStock && line.stock > 0)) return false;
    if (cat === "agotados" && line.stock !== 0) return false;
    if (cat !== "todas" && cat !== "bajo" && cat !== "agotados" && line.category !== cat) return false;
    return !q || `${line.name} ${line.detail ?? ""} ${line.productId}`.toLowerCase().includes(q);
  });
}
