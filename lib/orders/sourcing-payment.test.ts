import { beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({
  order: {} as Record<string, unknown>,
  charge: vi.fn(),
  commitInventory: vi.fn(),
  fiscal: vi.fn(),
  mail: vi.fn(),
  after: vi.fn(),
}));

vi.mock("next/headers", () => ({ headers: async () => new Headers() }));
vi.mock("next/server", () => ({ after: state.after }));
vi.mock("@/lib/auth", () => ({ auth: { api: { getSession: async () => ({ user: { id: "customer" } }) } } }));
vi.mock("@/app/api/account/auth", () => ({ requireCustomerSession: async () => ({ session: { user: { id: "customer" } }, error: null }) }));
vi.mock("@/lib/payments/culqi", () => ({ createCulqiCharge: state.charge, refundCulqiCharge: vi.fn() }));
vi.mock("@/lib/orders/inventory", () => ({
  commitOrderInventory: state.commitInventory,
  InsufficientStockError: class InsufficientStockError extends Error {},
}));
vi.mock("@/lib/orders/stock-alerts", () => ({
  minStockOf: async () => 7, notifyLowStock: vi.fn(), notifyStockShortages: vi.fn(),
}));
vi.mock("@/lib/orders/fiscal", () => ({ issueFiscalDocument: state.fiscal }));
vi.mock("@/lib/orders/customer-mail", () => ({ sendPaymentResultEmail: state.mail }));
vi.mock("@/lib/logger", () => ({ logger: { error: vi.fn() } }));
vi.mock("@/lib/db", () => {
  const select = () => ({
    from: () => ({
      where: () => ({
        limit: async () => [{ ...state.order }],
        for: () => ({ limit: async () => [{ ...state.order }] }),
      }),
    }),
  });
  const update = () => ({
    set: (values: Record<string, unknown>) => ({
      where: () => {
        if (values.cardAttemptStatus === "procesando") {
          const eligible = state.order.sourcingStatus === "confirmado" &&
            state.order.paymentStatus === "pendiente" && state.order.status === "pendiente" && !state.order.cardAttemptStatus;
          if (eligible) Object.assign(state.order, values);
          return { returning: async () => eligible ? [{ id: state.order.id }] : [] };
        }
        Object.assign(state.order, values);
        return Promise.resolve();
      },
    }),
  });
  const db = { select, update, transaction: async (fn: (tx: { select: typeof select; update: typeof update }) => Promise<unknown>) => fn({ select, update }) };
  return { db };
});

const request = () => new Request("http://localhost/api/orders/order/pay", {
  method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ token: "tok_test_123" }),
});
const params = { params: Promise.resolve({ id: "order" }) };

beforeEach(() => {
  state.order = {
    id: "order", userId: "customer", number: "#123", buyerName: "Cliente Prueba",
    buyerEmail: "cliente@example.com", buyerPhone: "987654321", shippingAddress: "Dirección",
    shippingDistrict: "Huayllay", totalCents: 7000000, depositCents: 3500000, paymentMethod: "tarjeta",
    paymentStatus: "pendiente", status: "pendiente", sourcingStatus: "pendiente", cardAttemptStatus: null,
  };
  state.charge.mockReset();
  state.commitInventory.mockReset().mockResolvedValue({ committed: true, lowStock: [], shortages: [] });
  state.fiscal.mockReset();
  state.mail.mockReset();
  state.after.mockReset();
});

describe("pago de pedidos bajo abastecimiento", () => {
  it("rechaza cobros antes de confirmar disponibilidad", async () => {
    const { POST } = await import("@/app/api/orders/[id]/pay/route");
    const response = await POST(request(), params);
    expect(response.status).toBe(409);
    expect(state.charge).not.toHaveBeenCalled();
  });

  it("admite un único intento concurrente y cobra solo el adelanto del 50 %", async () => {
    state.order.sourcingStatus = "confirmado";
    let finish!: (value: string) => void;
    state.charge.mockReturnValue(new Promise<string>((resolve) => { finish = resolve; }));
    const { POST } = await import("@/app/api/orders/[id]/pay/route");
    const first = POST(request(), params);
    await vi.waitFor(() => expect(state.charge).toHaveBeenCalledTimes(1));
    const second = await POST(request(), params);
    expect(second.status).toBe(409);
    finish("chr_123");
    expect((await first).status).toBe(200);
    expect(state.charge).toHaveBeenCalledWith(expect.objectContaining({ amountCents: 3500000 }), { retries: 0 });
    expect(state.order.paymentStatus).toBe("confirmado");
    expect(state.commitInventory).not.toHaveBeenCalled();
    expect(state.fiscal).not.toHaveBeenCalled();
    await state.after.mock.calls[0][0]();
    expect(state.mail).toHaveBeenCalledWith(expect.objectContaining({
      isSourcingOrder: true,
      depositCents: 3500000,
      accessPath: "/mi-cuenta/pedidos/order",
    }));
  });

  it("bloquea reintentos tras un resultado ambiguo de Culqi", async () => {
    state.order.sourcingStatus = "confirmado";
    state.charge.mockRejectedValue(new Error("timeout"));
    const { POST } = await import("@/app/api/orders/[id]/pay/route");
    expect((await POST(request(), params)).status).toBe(409);
    expect(state.order.cardAttemptStatus).toBe("revision");
    expect((await POST(request(), params)).status).toBe(409);
    expect(state.charge).toHaveBeenCalledTimes(1);
  });
});
