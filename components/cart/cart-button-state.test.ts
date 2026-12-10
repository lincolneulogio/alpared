import { describe, expect, it } from "vitest";
import { cartButtonState } from "./cart-button-state";

const base = { hasHydrated: true, inCartQty: 0, disabled: false, settling: false };

describe("cartButtonState", () => {
  it("espera a leer el carrito guardado", () => {
    expect(cartButtonState({ ...base, hasHydrated: false, inCartQty: 3 })).toBe("loading");
  });

  it("ofrece agregar si el artículo no está en el carrito", () => {
    expect(cartButtonState(base)).toBe("idle");
    expect(cartButtonState({ ...base, disabled: true })).toBe("disabled");
  });

  it("muestra el agregado reciente y luego permite quitar", () => {
    expect(cartButtonState({ ...base, inCartQty: 2, settling: true })).toBe("added");
    expect(cartButtonState({ ...base, inCartQty: 2 })).toBe("in-cart");
  });

  it("permite quitar un artículo agotado que ya estaba en el carrito", () => {
    expect(cartButtonState({ ...base, inCartQty: 1, disabled: true })).toBe("in-cart");
  });
});
