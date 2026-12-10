import { beforeEach, describe, expect, it, vi } from "vitest";

import { SourcingRuleError } from "@/lib/orders/sourcing-rules";

/** Capa HTTP de /api/admin/orders/[id]/sourcing: permisos, validación y traducción de errores. */
const state = vi.hoisted(() => ({
  authorized: true,
  requirement: undefined as unknown,
  overview: vi.fn(),
  confirm: vi.fn(),
  pay: vi.fn(),
  mail: vi.fn(),
}));

vi.mock("@/lib/admin/server-auth", () => ({
  getSiteStaffSession: async (requirement: unknown) => {
    state.requirement = requirement;
    return state.authorized
      ? { error: null, session: { user: { id: "staff", name: "Equipo" } } }
      : { error: Response.json({ error: "No autorizado" }, { status: 403 }), session: null };
  },
}));
vi.mock("@/lib/admin/orders/sourcing", () => ({ getSourcingOverview: state.overview, confirmSourcing: state.confirm }));
vi.mock("@/lib/admin/orders/supplier-payments", () => ({ registerSupplierPayment: state.pay }));
vi.mock("@/lib/orders/customer-mail", () => ({ sendAvailabilityConfirmedEmail: state.mail }));
vi.mock("@/lib/orders/inventory", () => ({ InsufficientStockError: class extends Error {} }));

const route = () => import("@/app/api/admin/orders/[id]/sourcing/route");
const params = { params: Promise.resolve({ id: "order" }) };
const json = (method: string, body: unknown) => new Request("http://localhost", {
  method, headers: { "content-type": "application/json" }, body: JSON.stringify(body),
});
const confirmation = { lines: [{ itemId: "item-1", supplierId: "sup-1", unitCostCents: 100_000 }] };

beforeEach(() => {
  state.authorized = true;
  state.overview.mockReset();
  state.confirm.mockReset();
  state.pay.mockReset();
  state.mail.mockReset();
});

describe("GET abastecimiento", () => {
  it("exige el módulo de pedidos", async () => {
    state.authorized = false;
    const { GET } = await route();
    expect((await GET(new Request("http://localhost"), params)).status).toBe(403);
    expect(state.requirement).toEqual({ module: "orders" });
    expect(state.overview).not.toHaveBeenCalled();
  });

  it("responde 404 si el pedido no existe y no-store si existe", async () => {
    const { GET } = await route();
    state.overview.mockResolvedValueOnce(null);
    expect((await GET(new Request("http://localhost"), params)).status).toBe(404);
    state.overview.mockResolvedValueOnce({ lines: [] });
    const response = await GET(new Request("http://localhost"), params);
    expect(response.status).toBe(200);
    expect(response.headers.get("Cache-Control")).toBe("no-store");
  });
});

describe("POST confirmación", () => {
  it("rechaza cuerpos inválidos sin tocar la base", async () => {
    const { POST } = await route();
    expect((await POST(json("POST", { lines: [] }), params)).status).toBe(400);
    expect((await POST(json("POST", { ...confirmation, extra: true }), params)).status).toBe(400);
    expect(state.confirm).not.toHaveBeenCalled();
  });

  it("traduce las reglas de abastecimiento a su código HTTP", async () => {
    state.confirm.mockRejectedValueOnce(new SourcingRuleError("No admite confirmación", 409));
    const { POST } = await route();
    const response = await POST(json("POST", confirmation), params);
    expect(response.status).toBe(409);
    expect(await response.json()).toEqual({ error: "No admite confirmación" });
    expect(state.mail).not.toHaveBeenCalled();
  });

  it("confirma con el actor de la sesión y envía el correo", async () => {
    state.confirm.mockResolvedValueOnce({ number: "#100", buyerName: "Ana", buyerEmail: "a@b.pe", totalCents: 1, paymentStatus: "pendiente", depositCents: 1 });
    const { POST } = await route();
    expect((await POST(json("POST", confirmation), params)).status).toBe(200);
    expect(state.confirm).toHaveBeenCalledWith("order", confirmation, { id: "staff", name: "Equipo" });
    expect(state.mail).toHaveBeenCalledWith(expect.objectContaining({ number: "#100", accessPath: "/mi-cuenta/pedidos/order" }));
  });
});

describe("PATCH pagos al productor", () => {
  it("exige medio y destino al preparar", async () => {
    const { PATCH } = await route();
    const response = await PATCH(json("PATCH", { itemId: "item-1", kind: "advance", action: "prepare", method: "yape" }), params);
    expect(response.status).toBe(400);
    expect(state.pay).not.toHaveBeenCalled();
  });

  it("responde 404 si la línea no existe", async () => {
    state.pay.mockResolvedValueOnce(false);
    const { PATCH } = await route();
    const response = await PATCH(json("PATCH", { itemId: "item-1", kind: "advance", action: "complete", reference: "OP-1" }), params);
    expect(response.status).toBe(404);
  });
});
