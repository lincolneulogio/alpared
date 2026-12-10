import { describe, expect, it } from "vitest";

import { assertCanPaySupplierBalance, assertCanRegisterBalance, assertCanRevertBalance, type BalanceOrderState } from "./balance-rules";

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

describe("reversión del saldo contra entrega", () => {
  const registered = { ...order, balanceStatus: "confirmado" as const };
  const unpaid = [{ supplierBalancePaidAt: null }];

  it("se permite antes de entregar y de pagar el saldo al productor", () => {
    expect(() => assertCanRevertBalance(registered, unpaid)).not.toThrow();
  });

  it("se bloquea si no hay saldo registrado, ya se entregó o ya se pagó al productor", () => {
    expect(() => assertCanRevertBalance(order, unpaid)).toThrow("no está registrado");
    expect(() => assertCanRevertBalance({ ...registered, status: "entregado" }, unpaid)).toThrow("entregado");
    expect(() => assertCanRevertBalance({ ...registered, shipmentStatus: "entregado" }, unpaid)).toThrow("entregado");
    expect(() => assertCanRevertBalance(registered, [{ supplierBalancePaidAt: new Date() }])).toThrow("productor");
    expect(() => assertCanRevertBalance({ ...registered, depositCents: null }, unpaid)).toThrow("no tiene saldo");
  });
});
