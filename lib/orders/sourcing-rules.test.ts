import { describe, expect, it } from "vitest";

import {
  SourcingRuleError,
  assertCanConfirmSourcing,
  assertCanRegisterPurchase,
  assertCustomerDepositCoversSupplierAdvances,
  resolveSourcingAssignments,
} from "./sourcing-rules";

const lines = [
  { id: "item-1", productId: "p1" },
  { id: "item-2", productId: "p2" },
];
const suppliers = [{ id: "s1", name: "Proveedor Puno" }];

describe("resolveSourcingAssignments", () => {
  it("copia proveedor y costo a cada línea", () => {
    const result = resolveSourcingAssignments(lines, [
      { itemId: "item-1", supplierId: "s1", unitCostCents: 1000 },
      { itemId: "item-2", supplierId: "s1", unitCostCents: 2500 },
    ], suppliers);
    expect(result).toEqual([
      { itemId: "item-1", supplierId: "s1", supplierName: "Proveedor Puno", unitCostCents: 1000 },
      { itemId: "item-2", supplierId: "s1", supplierName: "Proveedor Puno", unitCostCents: 2500 },
    ]);
  });

  it("exige asignar todas las líneas", () => {
    expect(() => resolveSourcingAssignments(lines, [
      { itemId: "item-1", supplierId: "s1", unitCostCents: 1000 },
    ], suppliers)).toThrow(SourcingRuleError);
  });

  it("rechaza proveedores inactivos o inexistentes", () => {
    expect(() => resolveSourcingAssignments([lines[0]], [
      { itemId: "item-1", supplierId: "otro", unitCostCents: 1000 },
    ], suppliers)).toThrow("inactivo");
  });

  it("rechaza costos no positivos y líneas duplicadas", () => {
    expect(() => resolveSourcingAssignments([lines[0]], [
      { itemId: "item-1", supplierId: "s1", unitCostCents: 0 },
    ], suppliers)).toThrow("mayor que cero");
    expect(() => resolveSourcingAssignments([lines[0]], [
      { itemId: "item-1", supplierId: "s1", unitCostCents: 100 },
      { itemId: "item-1", supplierId: "s1", unitCostCents: 100 },
    ], suppliers)).toThrow("una sola vez");
  });
});

describe("transiciones de abastecimiento", () => {
  it("exige que el adelanto del cliente cubra el anticipo al proveedor", () => {
    expect(() => assertCustomerDepositCoversSupplierAdvances(150_000, [
      { unitCostCents: 10_000, quantity: 10 },
    ])).not.toThrow();
    expect(() => assertCustomerDepositCoversSupplierAdvances(150_000, [
      { unitCostCents: 16_000, quantity: 10 },
    ])).toThrow("no alcanza para cubrir el anticipo de los proveedores");
  });

  it("solo confirma solicitudes pendientes y sin pagar", () => {
    expect(() => assertCanConfirmSourcing({ status: "pendiente", paymentStatus: "pendiente", sourcingStatus: "pendiente" })).not.toThrow();
    expect(() => assertCanConfirmSourcing({ status: "pendiente", paymentStatus: "pendiente", sourcingStatus: "confirmado" })).toThrow();
    expect(() => assertCanConfirmSourcing({ status: "cancelado", paymentStatus: "pendiente", sourcingStatus: "pendiente" })).toThrow();
    expect(() => assertCanConfirmSourcing({ status: "pendiente", paymentStatus: "pendiente", sourcingStatus: null })).toThrow();
  });

  it("registra la compra solo tras el pago y una única vez", () => {
    const paid = { status: "confirmado", paymentStatus: "confirmado", sourcingStatus: "confirmado" as const };
    expect(() => assertCanRegisterPurchase(paid, { supplierId: "s1", supplierPurchasedAt: null })).not.toThrow();
    expect(() => assertCanRegisterPurchase(paid, { supplierId: "s1", supplierPurchasedAt: new Date() })).toThrow("ya está registrado");
    expect(() => assertCanRegisterPurchase(paid, { supplierId: null, supplierPurchasedAt: null })).toThrow("proveedor");
    expect(() => assertCanRegisterPurchase({ ...paid, paymentStatus: "pendiente" }, { supplierId: "s1", supplierPurchasedAt: null })).toThrow("adelanto del cliente");
  });
});
