export interface CouponRule {
  kind: "percent" | "fixed";
  /** Porcentaje entero (1–100) o monto fijo en céntimos. */
  value: number;
  minSubtotalCents: number;
}

export function couponDiscountCents(subtotalCents: number, coupon: CouponRule): number {
  if (!Number.isSafeInteger(subtotalCents) || subtotalCents < 0) {
    throw new RangeError("El subtotal en céntimos es inválido.");
  }
  if (subtotalCents < coupon.minSubtotalCents) return 0;
  if (coupon.kind === "percent") {
    const percent = Math.min(100, Math.max(0, coupon.value));
    return Math.min(subtotalCents, Math.round((subtotalCents * percent) / 100));
  }
  return Math.min(subtotalCents, Math.max(0, coupon.value));
}
