import { describe, expect, it } from "vitest";

import { breakEvenAnimals, incomeStatement, incomeTaxCents, simulateScenario } from "./statement";

const params = { fixedCostsCents: 39_000, logisticsPerAnimalCents: 1_000, incomeTaxRate: 10 };

describe("estado de resultados", () => {
  it("reproduce el mes proyectado del plan: S/ 5 610 antes de impuestos", () => {
    const statement = incomeStatement([
      { animals: 150, revenueCents: 5_700_000, supplierCostCents: 4_950_000, logisticsCostCents: 150_000 },
    ], params);
    expect(statement.grossMarginCents).toBe(750_000);
    expect(statement.contributionCents).toBe(600_000);
    expect(statement.resultBeforeTaxCents).toBe(561_000);
    expect(statement.incomeTaxCents).toBe(56_100);
    expect(statement.contributionPerAnimalCents).toBe(4_000);
    expect(statement.breakEvenAnimals).toBe(9.75);
  });

  it("estima el flete faltante y excluye pedidos sin costo del productor", () => {
    const statement = incomeStatement([
      { animals: 10, revenueCents: 380_000, supplierCostCents: 330_000, logisticsCostCents: null },
      { animals: 5, revenueCents: 100_000, supplierCostCents: null, logisticsCostCents: 0 },
    ], params);
    expect(statement).toMatchObject({ orders: 1, animals: 10, logisticsCostCents: 10_000, estimatedLogisticsOrders: 1, missingCostOrders: 1 });
  });

  it("no calcula impuesto sobre pérdidas ni equilibrio sin contribución", () => {
    expect(incomeTaxCents(-100, 10)).toBe(0);
    expect(breakEvenAnimals(39_000, 0)).toBeNull();
  });
});

describe("simulador", () => {
  it("aplica el descuento mayorista a la contribución por animal", () => {
    const result = simulateScenario(
      { animals: 600, salePriceCents: 38_000, purchasePriceCents: 33_000, logisticsPerAnimalCents: 1_000, discountPerAnimalCents: 800 },
      { fixedCostsCents: 39_000, incomeTaxRate: 10 },
    );
    expect(result.contributionPerAnimalCents).toBe(3_200);
    expect(result.resultBeforeTaxCents).toBe(600 * 3_200 - 39_000);
  });
});
