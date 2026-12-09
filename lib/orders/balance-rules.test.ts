import { describe, expect, it } from "vitest";

import { assertCanPaySupplierBalance, assertCanRegisterBalance, type BalanceOrderState } from "./balance-rules";

const order: BalanceOrderState = {
  status: "en-camino", paymentStatus: "confirmado", shipmentStatus: "en-ruta",
  sourcingStatus: "confirmado", depositCents: 2_850_000, balanceStatus: "pendiente",
};
const line = { supplierId: "p1", supplierPurchasedAt: new Date(), supplierBalancePaidAt: null };

describe("saldo contra entrega", () => {
  it("se registra con el pedido en ruta y una sola vez", () => {
    expect(() => assertCanRegisterBalance(order)).not.toThrow();
    expect(() => assertCanRegisterBalance({ ...order, status: "preparando", shipmentStatus: "preparando" })).toThrow("contra entrega");
    expect(() => assertCanRegisterBalance({ ...order, balanceStatus: "confirmado" })).toThrow("ya está registrado");
    expect(() => assertCanRegisterBalance({ ...order, paymentStatus: "pendiente" })).toThrow("adelanto");
    expect(() => assertCanRegisterBalance({ ...order, depositCents: null })).toThrow("no tiene saldo");
  });
});

describe("saldo al productor", () => {
  it("solo después del anticipo y del cobro del saldo al cliente", () => {
    expect(() => assertCanPaySupplierBalance(order, line)).toThrow("después de cobrar el saldo");
    const settled = { ...order, balanceStatus: "confirmado" as const };
    expect(() => assertCanPaySupplierBalance(settled, line)).not.toThrow();
    expect(() => assertCanPaySupplierBalance(settled, { ...line, supplierPurchasedAt: null })).toThrow("anticipo");
    expect(() => assertCanPaySupplierBalance(settled, { ...line, supplierBalancePaidAt: new Date() })).toThrow("ya está pagado");
  });
});
