import { describe, expect, it } from "vitest";

import { treasuryPosition } from "./treasury";

const line = { unitCostCents: 33_000, quantity: 150, advancePaid: false, balancePaid: false };

describe("posición de caja", () => {
  it("tras el adelanto, el anticipo al productor está comprometido y el saldo aún no", () => {
    const position = treasuryPosition([{ depositCents: 2_850_000, depositConfirmed: true, balanceCents: 2_850_000, balanceConfirmed: false, lines: [line] }]);
    expect(position).toMatchObject({
      activeOrders: 1, collectedCents: 2_850_000, receivableCents: 2_850_000,
      supplierAdvancesDueCents: 2_475_000, supplierBalancesDueCents: 2_475_000, committedToSuppliersCents: 2_475_000,
    });
  });

  it("tras cobrar el saldo, el saldo al productor también está comprometido", () => {
    const position = treasuryPosition([{ depositCents: 2_850_000, depositConfirmed: true, balanceCents: 2_850_000, balanceConfirmed: true, lines: [{ ...line, advancePaid: true }] }]);
    expect(position.committedToSuppliersCents).toBe(2_475_000);
    expect(position.receivableCents).toBe(0);
  });

  it("ignora pedidos sin adelanto", () => {
    expect(treasuryPosition([{ depositCents: 1, depositConfirmed: false, balanceCents: 1, balanceConfirmed: false, lines: [line] }]).activeOrders).toBe(0);
  });
});
