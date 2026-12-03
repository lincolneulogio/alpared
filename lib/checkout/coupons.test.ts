import { describe, expect, it } from "vitest";

import { couponDiscountCents } from "@/lib/checkout/coupons";

describe("couponDiscountCents", () => {
  it("aplica un porcentaje sobre el subtotal", () => {
    expect(couponDiscountCents(10_000, { kind: "percent", value: 10, minSubtotalCents: 0 })).toBe(1000);
  });

  it("no descuenta si no se alcanza el mínimo", () => {
    expect(couponDiscountCents(1000, { kind: "fixed", value: 500, minSubtotalCents: 2000 })).toBe(0);
  });

  it("no deja el descuento por encima del subtotal", () => {
    expect(couponDiscountCents(400, { kind: "fixed", value: 900, minSubtotalCents: 0 })).toBe(400);
  });
});
