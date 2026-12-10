import { describe, expect, it } from "vitest";
import { buildSupplierStatement, type SupplierStatementSource } from "./statement";

const base: SupplierStatementSource = {
  itemId: "i1", orderId: "o1", orderNumber: "AR-1", orderStatus: "confirmado", orderDate: new Date("2026-11-01"),
  productName: "Alpaca", quantity: 2, unitCostCents: 100_001, depositCents: 150_000, advancePaidAt: null, balancePaidAt: null,
};

describe("buildSupplierStatement", () => {
  it("debe el costo completo mientras no se paga el anticipo", () => {
    const { lines, totals } = buildSupplierStatement([base]);
    expect(lines[0]).toMatchObject({ costCents: 200_002, advanceCents: 100_001, balanceCents: 100_001, paidCents: 0, dueCents: 200_002, status: "anticipo-pendiente" });
    expect(totals).toMatchObject({ dueCents: 200_002, advancesDueCents: 100_001, balancesDueCents: 100_001 });
  });

  it("tras el anticipo solo queda el saldo", () => {
    const { lines, totals } = buildSupplierStatement([{ ...base, advancePaidAt: new Date() }]);
    expect(lines[0]).toMatchObject({ paidCents: 100_001, dueCents: 100_001, status: "saldo-pendiente" });
    expect(totals).toMatchObject({ advancesDueCents: 0, balancesDueCents: 100_001 });
  });

  it("queda saldado con anticipo y saldo pagados", () => {
    const { lines, totals } = buildSupplierStatement([{ ...base, advancePaidAt: new Date(), balancePaidAt: new Date() }]);
    expect(lines[0]).toMatchObject({ paidCents: 200_002, dueCents: 0, status: "pagado" });
    expect(totals.dueCents).toBe(0);
  });

  it("en pago único el anticipo cubre todo el costo", () => {
    const { lines } = buildSupplierStatement([{ ...base, depositCents: null, advancePaidAt: new Date() }]);
    expect(lines[0]).toMatchObject({ advanceCents: 200_002, balanceCents: 0, dueCents: 0, status: "pagado" });
  });

  it("un pedido cancelado no genera deuda y separa lo ya pagado", () => {
    const { lines, totals } = buildSupplierStatement([
      { ...base, orderStatus: "cancelado", advancePaidAt: new Date() },
      { ...base, itemId: "i2", orderStatus: "cancelado" },
    ]);
    expect(lines.map((line) => line.status)).toEqual(["cancelado", "cancelado"]);
    expect(totals).toMatchObject({ dueCents: 0, paidCents: 100_001, paidOnCancelledCents: 100_001, costCents: 100_001 });
  });

  it("ordena del pedido más reciente al más antiguo", () => {
    const { lines } = buildSupplierStatement([
      { ...base, itemId: "old", orderDate: new Date("2026-01-01") },
      { ...base, itemId: "new", orderDate: new Date("2026-12-01") },
    ]);
    expect(lines.map((line) => line.itemId)).toEqual(["new", "old"]);
  });
});
