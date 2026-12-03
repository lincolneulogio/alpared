import { describe, expect, it } from "vitest";

import { cartLineKey, clampCartQuantity, maxOrderQuantity, orderQuantityRange, parseCartLineKey, reservesStock, stockTake } from "@/lib/checkout/stock-policy";

describe("stock y carrito", () => {
  it("reserva stock solo cuando el producto está disponible", () => {
    expect(reservesStock("disponible")).toBe(true);
    expect(reservesStock("bajo-pedido")).toBe(false);
  });

  it("separa producto y variante en la clave del carrito", () => {
    const key = cartLineKey("prod", "var");
    expect(parseCartLineKey(key)).toEqual({ productId: "prod", variantId: "var" });
    expect(parseCartLineKey("prod")).toEqual({ productId: "prod", variantId: null });
  });

  it("limita la cantidad al stock de productos disponibles", () => {
    expect(clampCartQuantity(2, 4, "disponible")).toBe(2);
    expect(clampCartQuantity(8, 4, "disponible")).toBe(4);
    expect(clampCartQuantity(2, 0, "disponible")).toBe(0);
  });

  it("limita los productos bajo pedido al stock registrado en inventario", () => {
    expect(maxOrderQuantity(29, "bajo-pedido")).toBe(29);
    expect(clampCartQuantity(47, 29, "bajo-pedido")).toBe(29);
    expect(clampCartQuantity(16, 29, "bajo-pedido")).toBe(16);
  });

  it("acepta pedidos grandes bajo pedido solo si no hay stock registrado", () => {
    expect(maxOrderQuantity(0, "bajo-pedido")).toBe(10000);
    expect(clampCartQuantity(200, 0, "bajo-pedido")).toBe(200);
    expect(clampCartQuantity(10001, 0, "bajo-pedido")).toBe(10000);
  });

  it("respeta el pedido mínimo del producto", () => {
    expect(orderQuantityRange(500, "disponible", 100)).toEqual({ min: 100, max: 500, purchasable: true });
    expect(clampCartQuantity(1, 500, "disponible", 100)).toBe(100);
    expect(clampCartQuantity(99, 500, "disponible", 100)).toBe(100);
    expect(clampCartQuantity(150, 500, "disponible", 100)).toBe(150);
    expect(clampCartQuantity(0, 500, "disponible", 100)).toBe(0);
  });

  it("no permite comprar si el stock no alcanza el pedido mínimo", () => {
    expect(orderQuantityRange(29, "bajo-pedido", 100).purchasable).toBe(false);
    expect(clampCartQuantity(100, 29, "bajo-pedido", 100)).toBe(0);
    expect(orderQuantityRange(0, "bajo-pedido", 100)).toEqual({ min: 100, max: 10000, purchasable: true });
  });

  it("descuenta hasta el stock disponible y reporta el faltante", () => {
    expect(stockTake(10, 4)).toEqual({ take: 4, shortage: 0 });
    expect(stockTake(3, 5)).toEqual({ take: 3, shortage: 2 });
    expect(stockTake(0, 2)).toEqual({ take: 0, shortage: 2 });
    expect(stockTake(-1, 2)).toEqual({ take: 0, shortage: 2 });
  });
});
