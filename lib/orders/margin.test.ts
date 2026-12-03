import { describe, expect, it } from "vitest";

import { marginRate, orderMargin } from "./margin";

describe("orderMargin", () => {
  it("resta el costo del proveedor y el descuento a la venta", () => {
    const margin = orderMargin([
      { lineTotalCents: 10_000, qty: 2, supplierUnitCostCents: 3_000 },
      { lineTotalCents: 5_000, qty: 1, supplierUnitCostCents: 4_000 },
    ], 1_000);
    expect(margin).toEqual({
      revenueCents: 14_000,
      costCents: 10_000,
      marginCents: 4_000,
      marginRate: 28.6,
      missingCostLines: 0,
    });
  });

  it("no calcula margen si falta el costo de alguna línea", () => {
    const margin = orderMargin([
      { lineTotalCents: 10_000, qty: 1, supplierUnitCostCents: 6_000 },
      { lineTotalCents: 2_000, qty: 1, supplierUnitCostCents: null },
    ]);
    expect(margin.marginCents).toBeNull();
    expect(margin.marginRate).toBeNull();
    expect(margin.missingCostLines).toBe(1);
  });

  it("admite márgenes negativos", () => {
    expect(orderMargin([{ lineTotalCents: 1_000, qty: 1, supplierUnitCostCents: 1_500 }]).marginCents).toBe(-500);
  });
});

describe("marginRate", () => {
  it("no divide entre cero", () => {
    expect(marginRate(100, 0)).toBeNull();
    expect(marginRate(250, 1_000)).toBe(25);
  });
});
