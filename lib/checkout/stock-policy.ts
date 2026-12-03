export function reservesStock(availability: "disponible" | "bajo-pedido"): boolean {
  return availability === "disponible";
}

export const MAX_ORDER_QUANTITY = 10000;

/**
 * Cantidad máxima que se puede pedir de un producto o variante.
 * El tope es siempre el stock registrado en inventario. Solo un producto
 * bajo pedido sin stock registrado (0) se acepta hasta el tope general,
 * porque se produce a pedido.
 */
export function maxOrderQuantity(
  stock: number | undefined,
  availability: "disponible" | "bajo-pedido",
): number {
  if (stock === undefined) return MAX_ORDER_QUANTITY;
  const available = Math.max(0, Math.min(MAX_ORDER_QUANTITY, Math.floor(stock)));
  if (availability === "bajo-pedido" && available === 0) return MAX_ORDER_QUANTITY;
  return available;
}

export interface OrderQuantityRange {
  min: number;
  max: number;
  /** false cuando el stock no alcanza el pedido mínimo. */
  purchasable: boolean;
}

/** Rango de cantidades que se puede pedir: del pedido mínimo al stock disponible. */
export function orderQuantityRange(
  stock: number | undefined,
  availability: "disponible" | "bajo-pedido",
  minOrderQuantity = 1,
): OrderQuantityRange {
  const min = Math.max(1, Math.min(MAX_ORDER_QUANTITY, Math.floor(minOrderQuantity) || 1));
  const max = maxOrderQuantity(stock, availability);
  return { min, max, purchasable: max >= min };
}

/**
 * Ajusta una cantidad del carrito a su rango válido. Devuelve 0 (quitar la
 * línea) si se pide 0 o menos, o si el stock no alcanza el pedido mínimo.
 */
export function clampCartQuantity(
  requested: number,
  stock: number | undefined,
  availability: "disponible" | "bajo-pedido",
  minOrderQuantity = 1,
): number {
  const { min, max, purchasable } = orderQuantityRange(stock, availability, minOrderQuantity);
  const normalized = Math.floor(requested);
  if (!purchasable || !(normalized > 0)) return 0;
  return Math.max(min, Math.min(max, normalized));
}

export function cartLineKey(productId: string, variantId?: string | null): string {
  return variantId ? `${productId}::${variantId}` : productId;
}

export function parseCartLineKey(lineKey: string): { productId: string; variantId: string | null } {
  const separator = lineKey.indexOf("::");
  if (separator === -1) return { productId: lineKey, variantId: null };
  return {
    productId: lineKey.slice(0, separator),
    variantId: lineKey.slice(separator + 2) || null,
  };
}

export interface StockTake {
  /** Unidades que se descuentan del inventario. */
  take: number;
  /** Unidades pedidas que el inventario no cubre. */
  shortage: number;
}

/**
 * Cuántas unidades descontar al confirmar el pago de una línea "disponible".
 * Nunca deja el stock en negativo: lo que falte se informa como faltante para
 * que el equipo lo abastezca con el proveedor.
 */
export function stockTake(stock: number, quantity: number): StockTake {
  const take = Math.max(0, Math.min(Math.floor(stock), quantity));
  return { take, shortage: quantity - take };
}
