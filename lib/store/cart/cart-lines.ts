import type { CatalogProduct } from "@/components/catalog/data";
import { formatPEN } from "@/lib/currency";
import { clampCartQuantity, orderQuantityRange, parseCartLineKey } from "@/lib/checkout/stock-policy";
import type { CartLine, CartLineDetailed, UnavailableCartLine } from "./types";

/**
 * Reglas puras del carrito: resolver líneas con los productos del servidor y
 * calcular altas, cambios y bajas respetando stock y pedido mínimo.
 */

export const MAX_LINE_QUANTITY = 10_000;

const productIdOf = (lineId: string) => parseCartLineKey(lineId).productId;

function findVariant(product: CatalogProduct, variantId: string | null | undefined) {
  return variantId ? product.variants?.find((item) => item.id === variantId) : undefined;
}

/** Líneas con producto, precio de la variante y total; omite las que ya no existen. */
export function resolveCartLines(lines: readonly CartLine[], products: readonly CatalogProduct[]): CartLineDetailed[] {
  const productsById = new Map(products.map((product) => [product.id, product]));
  return lines.flatMap((line) => {
    const { productId, variantId } = parseCartLineKey(line.id);
    const product = productsById.get(productId);
    if (!product) return [];
    const variant = findVariant(product, variantId);
    if (variantId && !variant) return [];
    const priceValue = variant && variant.priceValue > 0 ? variant.priceValue : product.priceValue;
    const stock = variant ? variant.stock : product.stock;
    const named = variant
      ? { ...product, name: `${product.name} · ${variant.name}`, priceValue, price: formatPEN(priceValue), stock }
      : { ...product, stock };
    return [{ ...line, product: named, lineTotal: priceValue * line.qty }];
  });
}

/** Cantidad permitida para una línea; sin datos del producto se trata como bajo pedido. */
export function quantityLimit(products: readonly CatalogProduct[], lineId: string, requested: number): number {
  const { productId, variantId } = parseCartLineKey(lineId);
  const product = products.find((item) => item.id === productId);
  if (!product) return clampCartQuantity(requested, undefined, "bajo-pedido");
  const variant = findVariant(product, variantId);
  return clampCartQuantity(requested, variant ? variant.stock : product.stock, product.availability, product.minOrderQuantity);
}

/** Líneas que no se pueden comprar tal cual, con la cantidad sugerida si la hay. */
export function unavailableCartLines(lines: readonly CartLine[], products: readonly CatalogProduct[]): UnavailableCartLine[] {
  const productsById = new Map(products.map((product) => [product.id, product]));
  return lines.flatMap((line) => {
    const { productId, variantId } = parseCartLineKey(line.id);
    const product = productsById.get(productId);
    if (!product) return [{ id: line.id, qty: line.qty }];
    const variant = findVariant(product, variantId);
    if ((variantId && !variant) || (!variantId && product.variants?.length)) return [{ id: line.id, qty: line.qty, product }];
    const range = orderQuantityRange(variant ? variant.stock : product.stock, product.availability, product.minOrderQuantity);
    if (!range.purchasable) return [{ id: line.id, qty: line.qty, product, suggestedQty: 0 }];
    if (line.qty > range.max) return [{ id: line.id, qty: line.qty, product, suggestedQty: range.max }];
    if (line.qty < range.min) return [{ id: line.id, qty: line.qty, product, suggestedQty: range.min }];
    return [];
  });
}

/** Productos que aún tienen alguna línea en el carrito. */
export function productsInUse(lines: readonly CartLine[], products: readonly CatalogProduct[]): CatalogProduct[] {
  const ids = new Set(lines.map((line) => productIdOf(line.id)));
  return products.filter((product) => ids.has(product.id));
}

export interface CartSnapshot {
  rawLines: CartLine[];
  products: CatalogProduct[];
  productsLoaded: boolean;
}

/** Suma `qty` a una línea (o la crea). Devuelve null si no cambia nada. */
export function addToCart(state: CartSnapshot, id: string, qty: number): Partial<CartSnapshot> | null {
  const safeQty = Math.max(1, Math.min(MAX_LINE_QUANTITY, Math.floor(qty)));
  const productId = productIdOf(id);
  const alreadyLoaded = state.products.some((product) => product.id === productId);
  const found = state.rawLines.find((line) => line.id === id);
  const nextQty = quantityLimit(state.products, id, (found?.qty ?? 0) + safeQty);

  if (!found) {
    if (nextQty === 0) return null;
    return { rawLines: [...state.rawLines, { id, qty: nextQty }], productsLoaded: state.productsLoaded && alreadyLoaded };
  }
  if (nextQty === 0) {
    return {
      rawLines: state.rawLines.filter((line) => line.id !== id),
      products: state.products.filter((product) => product.id !== productId),
    };
  }
  return {
    rawLines: state.rawLines.map((line) => (line.id === id ? { ...line, qty: nextQty } : line)),
    productsLoaded: state.productsLoaded && alreadyLoaded,
  };
}

/** Fija la cantidad de una línea; 0 o menos la elimina. */
export function setCartQuantity(state: CartSnapshot, id: string, qty: number): Pick<CartSnapshot, "rawLines" | "products"> {
  const nextQty = quantityLimit(state.products, id, qty);
  const rawLines = nextQty <= 0
    ? state.rawLines.filter((line) => line.id !== id)
    : state.rawLines.map((line) => (line.id === id ? { ...line, qty: nextQty } : line));
  return { rawLines, products: productsInUse(rawLines, state.products) };
}

/** Quita una línea y el producto si ninguna otra línea (variante) lo usa. */
export function removeFromCart(state: CartSnapshot, id: string): Pick<CartSnapshot, "rawLines" | "products"> {
  const rawLines = state.rawLines.filter((line) => line.id !== id);
  return { rawLines, products: productsInUse(rawLines, state.products) };
}
