import { describe, expect, it } from "vitest";
import { isPurchasable } from "./stock-alerts";

describe("isPurchasable", () => {
  it("lo bajo pedido siempre se puede pedir mientras esté activo", () => {
    expect(isPurchasable({ isActive: true, availability: "bajo-pedido", stock: 0 })).toBe(true);
    expect(isPurchasable({ isActive: false, availability: "bajo-pedido", stock: 5 })).toBe(false);
  });

  it("lo disponible necesita stock", () => {
    expect(isPurchasable({ isActive: true, availability: "disponible", stock: 0 })).toBe(false);
    expect(isPurchasable({ isActive: true, availability: "disponible", stock: 1 })).toBe(true);
  });
});
