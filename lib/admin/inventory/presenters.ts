export const DEFAULT_MIN_STOCK = 7;

export interface InventoryVariant {
  id: string;
  productId: string;
  name: string;
  sku: string;
  stock: number;
  isActive: boolean;
}

export interface InventoryProductRow {
  id: string;
  name: string;
  category: string;
  categoryLabel: string;
  stock: number;
}

export function groupVariants(rows: InventoryVariant[]): Map<string, InventoryVariant[]> {
  const byProduct = new Map<string, InventoryVariant[]>();
  for (const row of rows) {
    const list = byProduct.get(row.productId) ?? [];
    list.push(row);
    byProduct.set(row.productId, list);
  }
  return byProduct;
}

export function presentProduct(product: InventoryProductRow, variants: InventoryVariant[]) {
  return {
    id: product.id,
    name: product.name,
    category: product.category,
    categoryLabel: product.categoryLabel,
    stock: product.stock,
    variants: variants.map(({ id, name, sku, stock, isActive }) => ({ id, name, sku, stock, isActive })),
  };
}

export function formatMovementDate(date: Date): string {
  return date.toLocaleString("es-PE", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function presentMovement(movement: {
  id: string;
  productId: string;
  productName: string;
  type: string;
  quantity: number;
  reason: string;
  createdAt: Date;
  createdBy: string;
}) {
  return {
    id: movement.id,
    productId: movement.productId,
    productName: movement.productName,
    type: movement.type,
    qty: movement.quantity,
    reason: movement.reason,
    date: formatMovementDate(movement.createdAt),
    user: movement.createdBy,
  };
}
