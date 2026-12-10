import { describe, expect, it } from "vitest";

import { balanceCents, depositCentsFor, firstChargeCents, splitInTwo, supplierPaidCents, supplierPaymentSplit } from "./payment-plan";

describe("plan de pagos 50 % / 50 %", () => {
  it("divide el lote de 150 animales del plan de negocios", () => {
    expect(splitInTwo(5_700_000)).toEqual({ firstCents: 2_850_000, secondCents: 2_850_000 });
    expect(supplierPaymentSplit(33_000, 150)).toEqual({ firstCents: 2_475_000, secondCents: 2_475_000 });
  });

  it("deja el céntimo impar en el adelanto", () => {
    expect(splitInTwo(101)).toEqual({ firstCents: 51, secondCents: 50 });
    expect(depositCentsFor(101)).toBe(51);
  });

  it("los pedidos antiguos cobran el total y no tienen saldo", () => {
    expect(firstChargeCents({ totalCents: 1_000, depositCents: null })).toBe(1_000);
    expect(balanceCents({ totalCents: 1_000, depositCents: null })).toBe(0);
    expect(balanceCents({ totalCents: 1_000, depositCents: 500 })).toBe(500);
  });

  it("rechaza importes inválidos", () => {
    expect(() => splitInTwo(-1)).toThrow(RangeError);
    expect(() => splitInTwo(1.5)).toThrow(RangeError);
  });
});

describe("importe ya pagado a productores", () => {
  const line = { supplierUnitCostCents: 1_001, quantity: 3, supplierPurchasedAt: null, supplierBalancePaidAt: null };

  it("suma anticipos y saldos pagados en pedidos en dos partes", () => {
    expect(supplierPaidCents([line], true)).toBe(0);
    expect(supplierPaidCents([{ ...line, supplierPurchasedAt: new Date() }], true)).toBe(1_502);
    expect(supplierPaidCents([{ ...line, supplierPurchasedAt: new Date(), supplierBalancePaidAt: new Date() }], true)).toBe(3_003);
  });

  it("en pedidos antiguos el anticipo es el pago único y sin costo no suma", () => {
    expect(supplierPaidCents([{ ...line, supplierPurchasedAt: "2026-01-01" }], false)).toBe(3_003);
    expect(supplierPaidCents([{ ...line, supplierUnitCostCents: null, supplierPurchasedAt: new Date() }], true)).toBe(0);
  });
});
