import { describe, expect, it } from "vitest";

import { mergeCartLines } from "@/lib/store/cart-sync";

describe("sincronización del carrito", () => {
  it("no suma dos veces la misma cantidad local y remota", () => {
    expect(mergeCartLines(
      [{ id: "alpaca", qty: 2 }],
      [{ productId: "alpaca", variantId: null, qty: 2 }],
    )).toEqual([{ id: "alpaca", qty: 2 }]);
  });

  it("conserva la cantidad local más reciente y agrega líneas solo remotas", () => {
    expect(mergeCartLines(
      [{ id: "alpaca", qty: 2 }],
      [
        { productId: "alpaca", variantId: null, qty: 4 },
        { productId: "ovino", variantId: null, qty: 1 },
      ],
    )).toEqual([
      { id: "alpaca", qty: 2 },
      { id: "ovino", qty: 1 },
    ]);
  });
});
