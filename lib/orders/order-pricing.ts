/**
 * Precio de una solicitud de pedido a partir del catálogo vigente. Puro: sin
 * base de datos, para poder probar las reglas por separado.
 */
import { orderQuantityRange } from "@/lib/checkout/stock-policy";
import { exemptTaxSplit } from "@/lib/checkout/tax";
import { totalAnimals, wholesaleDiscountCents, type WholesalePolicy } from "@/lib/checkout/wholesale";
import { depositCentsFor } from "@/lib/orders/payment-plan";

export class CheckoutError extends Error {
  constructor(message: string, readonly statusCode: 400 | 409) {
    super(message);
    this.name = "CheckoutError";
  }
}

export const UNAVAILABLE_MESSAGE = "Uno o más artículos ya no están disponibles. Actualiza tu carrito.";

type Availability = "disponible" | "bajo-pedido";

export interface PricingProduct {
  id: string;
  name: string;
  priceCents: number;
  stock: number;
  availability: Availability;
  minOrderQuantity: number;
}

export interface PricingVariant {
  id: string;
  productId: string;
  name: string;
  priceCents: number | null;
  stock: number;
}

export interface RequestedLine {
  productId: string;
  variantId?: string | null;
  qty: number;
}

export interface PricedLine<P extends PricingProduct, V extends PricingVariant> {
  product: P;
  variant: V | undefined;
  qty: number;
  unitPriceCents: number;
  lineTotalCents: number;
}

export interface OrderTotals {
  animals: number;
  subtotalCents: number;
  discountCents: number;
  shippingCents: number;
  totalCents: number;
  taxBaseCents: number;
  igvCents: number;
  depositCents: number;
}

/** Valida cada línea contra el catálogo activo y calcula su importe. */
export function priceOrderLines<P extends PricingProduct, V extends PricingVariant>(
  requested: readonly RequestedLine[],
  productsById: ReadonlyMap<string, P>,
  variantsByProduct: ReadonlyMap<string, readonly V[]>,
): PricedLine<P, V>[] {
  return requested.map(({ productId, variantId, qty }) => {
    const product = productsById.get(productId);
    if (!product) throw new CheckoutError(UNAVAILABLE_MESSAGE, 409);
    const variants = variantsByProduct.get(productId) ?? [];
    const variant = variantId ? variants.find((item) => item.id === variantId) : undefined;
    if ((variants.length > 0 && !variant) || (variantId && !variant)) throw new CheckoutError(UNAVAILABLE_MESSAGE, 409);
    const unitPriceCents = variant?.priceCents ?? product.priceCents;
    if (unitPriceCents <= 0) throw new CheckoutError(UNAVAILABLE_MESSAGE, 409);
    const range = orderQuantityRange(variant ? variant.stock : product.stock, product.availability, product.minOrderQuantity);
    if (!range.purchasable || range.max === 0) throw new CheckoutError(UNAVAILABLE_MESSAGE, 409);
    const lineName = variant ? `${product.name} · ${variant.name}` : product.name;
    if (qty > range.max) {
      throw new CheckoutError(`Solo hay ${range.max} disponible${range.max === 1 ? "" : "s"} de ${lineName}. Ajusta la cantidad en tu carrito.`, 409);
    }
    if (qty < range.min) {
      throw new CheckoutError(`El pedido mínimo de ${lineName} es ${range.min}. Ajusta la cantidad en tu carrito.`, 409);
    }
    return { product, variant, qty, unitPriceCents, lineTotalCents: unitPriceCents * qty };
  });
}

/**
 * Totales del pedido: descuento mayorista automático, flete incluido (0),
 * venta exonerada de IGV y adelanto del 50 %.
 */
export function orderTotals(lines: readonly { qty: number; lineTotalCents: number }[], wholesale: WholesalePolicy): OrderTotals {
  const subtotalCents = lines.reduce((sum, line) => sum + line.lineTotalCents, 0);
  const animals = totalAnimals(lines);
  const discountCents = wholesaleDiscountCents(animals, subtotalCents, wholesale);
  const shippingCents = 0;
  const totalCents = subtotalCents - discountCents + shippingCents;
  if (totalCents <= 0) throw new CheckoutError("El total del pedido debe ser mayor que cero.", 400);
  const tax = exemptTaxSplit(totalCents);
  return {
    animals,
    subtotalCents,
    discountCents,
    shippingCents,
    totalCents,
    taxBaseCents: tax.baseCents,
    igvCents: tax.igvCents,
    depositCents: depositCentsFor(totalCents),
  };
}
