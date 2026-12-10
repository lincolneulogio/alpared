import { beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({ order: {} as Record<string, unknown>, updates: [] as Record<string, unknown>[] }));
vi.mock("@/app/api/account/auth", () => ({
  requireCustomerSession: async () => ({ session: { user: { id: "customer" } }, error: null }),
}));
vi.mock("uploadthing/server", () => ({ UTApi: class { deleteFiles = vi.fn(); } }));
vi.mock("@/lib/logger", () => ({ logger: { error: vi.fn() } }));
vi.mock("@/lib/db", () => ({
  db: {
    transaction: async (fn: (tx: unknown) => Promise<unknown>) => fn({
      select: () => ({ from: () => ({ where: () => ({ for: () => ({ limit: async () => [state.order] }) }) }) }),
      update: () => ({ set: (values: Record<string, unknown>) => {
        state.updates.push(values);
        return { where: async () => undefined };
      } }),
    }),
  },
}));

const params = { params: Promise.resolve({ id: "order" }) };
const request = () => new Request("http://localhost", {
  method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ reference: "operacion-123" }),
});

beforeEach(() => {
  state.order = { userId: "customer", sourcingStatus: "pendiente", status: "pendiente", paymentStatus: "pendiente", paymentMethod: "yape" };
  state.updates = [];
});

describe("referencia de pago manual", () => {
  it("rechaza la referencia antes de confirmar disponibilidad", async () => {
    const { POST } = await import("@/app/api/orders/[id]/payment-reference/route");
    expect((await POST(request(), params)).status).toBe(409);
    expect(state.updates).toHaveLength(0);
  });

  it("no permite registrar referencias de otra cuenta", async () => {
    state.order.userId = "other";
    state.order.sourcingStatus = "confirmado";
    const { POST } = await import("@/app/api/orders/[id]/payment-reference/route");
    expect((await POST(request(), params)).status).toBe(404);
    expect(state.updates).toHaveLength(0);
  });

  it("registra la referencia después de confirmar, sin marcar el pago como aprobado", async () => {
    state.order.sourcingStatus = "confirmado";
    const { POST } = await import("@/app/api/orders/[id]/payment-reference/route");
    expect((await POST(request(), params)).status).toBe(200);
    expect(state.updates).toEqual([{ paymentReference: "operacion-123" }]);
  });
});
