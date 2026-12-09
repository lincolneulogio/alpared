import { describe, expect, it } from "vitest";

import { normalizeWholesalePolicy, totalAnimals, wholesaleDiscountCents } from "./wholesale";

describe("descuento mayorista", () => {
  it("descuenta S/ 8 por animal desde 600 animales", () => {
    expect(wholesaleDiscountCents(599, 10_000_000)).toBe(0);
    expect(wholesaleDiscountCents(600, 30_000_000)).toBe(480_000);
  });

  it("nunca supera el subtotal y se desactiva con 0", () => {
    expect(wholesaleDiscountCents(1_000, 100)).toBe(100);
    expect(wholesaleDiscountCents(1_000, 1_000_000, { minAnimals: 0, discountPerAnimalCents: 800 })).toBe(0);
  });

  it("cuenta animales y normaliza la política guardada", () => {
    expect(totalAnimals([{ qty: 45 }, { qty: 60 }, { qty: 45 }])).toBe(150);
    expect(normalizeWholesalePolicy({ minAnimals: -1, discountPerAnimalCents: 500 })).toEqual({ minAnimals: 600, discountPerAnimalCents: 500 });
  });
});
