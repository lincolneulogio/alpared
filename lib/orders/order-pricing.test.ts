import { describe, expect, it } from "vitest";

import { CheckoutError, orderTotals, priceOrderLines, type PricingProduct, type PricingVariant } from "@/lib/orders/order-pricing";

const product = (overrides: Partial<PricingProduct> = {}): PricingProduct => ({
  id: "p1", name: "Ovino", priceCents: 50_000, stock: 0, availability: "bajo-pedido", minOrderQuantity: 1, ...overrides,
});
const variant = (overrides: Partial<PricingVariant> = {}): PricingVariant => ({
  id: "v1", productId: "p1", name: "Macho", priceCents: 60_000, stock: 5, ...overrides,
});
const catalog = (p: PricingProduct, variants: PricingVariant[] = []) =>
  [new Map([[p.id, p]]), new Map([[p.id, variants]])] as const;

describe("priceOrderLines", () => {
  it("usa el precio de la variante y calcula el importe de la línea", () => {
    const [products, variants] = catalog(product(), [variant()]);
    const [line] = priceOrderLines([{ productId: "p1", variantId: "v1", qty: 2 }], products, variants);
    expect(line).toMatchObject({ unitPriceCents: 60_000, lineTotalCents: 120_000 });
  });

  it("exige elegir variante cuando el artículo las tiene", () => {
    const [products, variants] = catalog(product(), [variant()]);
    expect(() => priceOrderLines([{ productId: "p1", qty: 1 }], products, variants)).toThrow(CheckoutError);
  });

  it("respeta el pedido mínimo y el stock de la variante", () => {
    const [products, variants] = catalog(product({ minOrderQuantity: 3 }), [variant({ stock: 4 })]);
    expect(() => priceOrderLines([{ productId: "p1", variantId: "v1", qty: 2 }], products, variants)).toThrow(/pedido mínimo/);
    expect(() => priceOrderLines([{ productId: "p1", variantId: "v1", qty: 5 }], products, variants)).toThrow(/Solo hay 4/);
  });

  it("rechaza artículos sin precio", () => {
    const [products, variants] = catalog(product({ priceCents: 0 }));
    expect(() => priceOrderLines([{ productId: "p1", qty: 1 }], products, variants)).toThrow(CheckoutError);
  });
});

describe("orderTotals", () => {
  it("aplica el descuento mayorista y el adelanto del 50 %", () => {
    const totals = orderTotals([{ qty: 600, lineTotalCents: 600 * 50_000 }], { minAnimals: 600, discountPerAnimalCents: 800 });
    expect(totals.discountCents).toBe(480_000);
    expect(totals.totalCents).toBe(30_000_000 - 480_000);
    expect(totals.depositCents).toBe(totals.totalCents / 2);
    expect(totals.igvCents).toBe(0);
  });

  it("no acepta un total de cero", () => {
    expect(() => orderTotals([{ qty: 1, lineTotalCents: 0 }], { minAnimals: 0, discountPerAnimalCents: 0 })).toThrow(CheckoutError);
  });
});
