import { beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({
  order: {} as Record<string, unknown>,
  charge: {} as Record<string, unknown>,
  authorization: true,
  updates: [] as Record<string, unknown>[],
  entries: [] as Record<string, unknown>[],
  verify: vi.fn(),
  fiscal: vi.fn(),
  commitInventory: vi.fn(),
}));
vi.mock("next/server", () => ({ after: vi.fn() }));
vi.mock("@/lib/admin/server-auth", () => ({
  getSiteStaffSession: async (superadminOnly: boolean) => {
    if (!superadminOnly || !state.authorization) return { error: Response.json({ error: "No autorizado" }, { status: 403 }), session: null };
    return { error: null, session: { user: { id: "super", name: "Super" } } };
  },
}));
vi.mock("@/lib/payments/culqi", () => ({ getCulqiChargeOutcomeForReconciliation: state.verify }));
vi.mock("@/lib/orders/inventory", () => ({ commitOrderInventory: state.commitInventory }));
vi.mock("@/lib/orders/stock-alerts", () => ({
  minStockOf: async () => 7, notifyLowStock: vi.fn(), notifyStockShortages: vi.fn(),
}));
vi.mock("@/lib/orders/fiscal", () => ({ issueFiscalDocument: state.fiscal }));
vi.mock("@/lib/orders/customer-mail", () => ({ sendPaymentResultEmail: vi.fn() }));
vi.mock("@/lib/logger", () => ({ logger: { error: vi.fn() } }));
vi.mock("@/lib/db", () => {
  const select = () => ({ from: () => ({ where: () => ({
    limit: async () => [{ ...state.order }],
    for: () => ({ limit: async () => [{ ...state.order }] }),
  }) }) });
  const tx = {
    select,
    update: () => ({ set: (values: Record<string, unknown>) => {
      state.updates.push(values);
      Object.assign(state.order, values);
      return { where: async () => undefined };
    } }),
    insert: () => ({ values: async (values: Record<string, unknown>) => { state.entries.push(values); } }),
  };
  return { db: { select, transaction: async (fn: (value: typeof tx) => Promise<unknown>) => fn(tx) } };
});

const request = () => new Request("http://localhost", {
  method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ chargeId: "chr_test_123" }),
});
const params = { params: Promise.resolve({ id: "order" }) };

beforeEach(() => {
  state.authorization = true;
  state.order = { id: "order", number: "#123", sourcingStatus: "confirmado", paymentMethod: "tarjeta",
    status: "pendiente", paymentStatus: "pendiente", cardAttemptStatus: "revision", totalCents: 7000000, depositCents: 3500000, userId: "customer" };
  state.charge = { id: "chr_test_123", amount: 3500000, metadata: { order_id: "order" } };
  state.updates = []; state.entries = [];
  state.verify.mockReset().mockImplementation(async () => ({ outcome: "successful", charge: state.charge }));
  state.fiscal.mockReset();
  state.commitInventory.mockReset().mockResolvedValue({ committed: true, lowStock: [], shortages: [] });
});

describe("conciliación de cargos", () => {
  it("solo permite al superadministrador consultar y conciliar", async () => {
    state.authorization = false;
    const { POST } = await import("@/app/api/admin/orders/[id]/reconcile-card/route");
    expect((await POST(request(), params)).status).toBe(403);
    expect(state.verify).not.toHaveBeenCalled();
  });

  it.each([
    ["otro pedido", { id: "chr_test_123", amount: 3500000, metadata: { order_id: "other" } }],
    ["el total en vez del adelanto", { id: "chr_test_123", amount: 7000000, metadata: { order_id: "order" } }],
    ["otro importe", { id: "chr_test_123", amount: 1, metadata: { order_id: "order" } }],
  ])("rechaza un cargo con %s", async (_label, charge) => {
    state.charge = charge;
    const { POST } = await import("@/app/api/admin/orders/[id]/reconcile-card/route");
    expect((await POST(request(), params)).status).toBe(409);
    expect(state.updates).toHaveLength(0);
  });

  it("confirma el adelanto coincidente y registra auditoría sin tocar inventario", async () => {
    const { POST } = await import("@/app/api/admin/orders/[id]/reconcile-card/route");
    expect((await POST(request(), params)).status).toBe(200);
    expect(state.updates).toEqual([expect.objectContaining({
      paymentStatus: "confirmado", culqiChargeId: "chr_test_123", cardAttemptStatus: null,
    })]);
    expect(state.fiscal).not.toHaveBeenCalled();
    expect(state.commitInventory).not.toHaveBeenCalled();
    expect(state.entries).toEqual(expect.arrayContaining([expect.objectContaining({ actorId: "super" })]));
    expect((await POST(request(), params)).status).toBe(200);
    expect(state.verify).toHaveBeenCalledTimes(1);
  });

  it("libera un nuevo intento cuando Culqi verifica que el cargo fue rechazado", async () => {
    state.charge = { ...state.charge, current_amount: 0, state: "Rechazada", response_code: "venta_rechazada" };
    state.verify.mockResolvedValue({ outcome: "rejected", charge: state.charge });
    const { POST } = await import("@/app/api/admin/orders/[id]/reconcile-card/route");
    const response = await POST(request(), params);
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ ok: true, rejected: true });
    expect(state.order.cardAttemptStatus).toBeNull();
    expect(state.order.paymentStatus).toBe("pendiente");
    expect(state.entries).toEqual(expect.arrayContaining([expect.objectContaining({
      action: expect.stringContaining("fue rechazado en Culqi"),
    })]));
  });
});
