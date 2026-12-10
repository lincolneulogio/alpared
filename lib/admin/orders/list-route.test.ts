import { beforeEach, describe, expect, it, vi } from "vitest";

/** Capa HTTP de listado, resumen y detalle de pedidos del panel. */
const state = vi.hoisted(() => ({
  authorized: true,
  requirements: [] as unknown[],
  list: vi.fn(),
  detail: vi.fn(),
  summary: vi.fn(),
}));

vi.mock("@/lib/admin/server-auth", () => ({
  requireSiteStaff: async (requirement: unknown) => {
    state.requirements.push(requirement);
    return state.authorized ? null : Response.json({ error: "No autorizado" }, { status: 403 });
  },
  getSiteStaffSession: vi.fn(),
}));
vi.mock("@/lib/admin/orders/list", () => ({ listOrdersPage: state.list, getOrderForAdmin: state.detail }));
vi.mock("@/lib/admin/orders/summary", () => ({ getOrderSummary: state.summary }));
vi.mock("@/lib/admin/orders/patch", () => ({ patchOrder: vi.fn(), dispatchPatchEffects: vi.fn() }));
vi.mock("@/lib/admin/orders/status", () => ({ changeOrderStatus: vi.fn() }));
vi.mock("@/lib/orders/stock-alerts", () => ({ notifyLowStock: vi.fn() }));
vi.mock("@/lib/orders/inventory", () => ({ InsufficientStockError: class extends Error {} }));

const get = (query = "") => new Request(`http://localhost/api/admin/orders${query}`);

beforeEach(() => {
  state.authorized = true;
  state.requirements = [];
  state.list.mockReset().mockResolvedValue({ items: [], total: 0, page: 1, pageSize: 20 });
  state.detail.mockReset();
  state.summary.mockReset().mockResolvedValue({ total: 0 });
});

describe("GET /api/admin/orders", () => {
  it("exige el módulo de pedidos antes de consultar", async () => {
    state.authorized = false;
    const { GET } = await import("@/app/api/admin/orders/route");
    expect((await GET(get())).status).toBe(403);
    expect(state.requirements).toEqual([{ module: "orders" }]);
    expect(state.list).not.toHaveBeenCalled();
  });

  it("aplica valores por defecto y convierte los filtros de la URL", async () => {
    const { GET } = await import("@/app/api/admin/orders/route");
    const response = await GET(get("?page=3&pageSize=10&stages=preparacion,cerrado&excludeCancelled=1&q=%23AR-1"));
    expect(response.status).toBe(200);
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    expect(state.list).toHaveBeenCalledWith({
      page: 3, pageSize: 10, stages: ["preparacion", "cerrado"], excludeCancelled: true, q: "#AR-1", sort: "createdAt", dir: "desc",
    });
  });

  it.each([
    ["tamaño de página excesivo", "?pageSize=1000"],
    ["etapa desconocida", "?stages=inventada"],
    ["parámetro no previsto", "?userId=x"],
    ["orden no permitido", "?sort=buyerEmail"],
  ])("rechaza %s con 400", async (_case, query) => {
    const { GET } = await import("@/app/api/admin/orders/route");
    expect((await GET(get(query))).status).toBe(400);
    expect(state.list).not.toHaveBeenCalled();
  });
});

describe("resumen y detalle", () => {
  it("el resumen exige el módulo de pedidos", async () => {
    state.authorized = false;
    const { GET } = await import("@/app/api/admin/orders/summary/route");
    expect((await GET()).status).toBe(403);
    expect(state.summary).not.toHaveBeenCalled();
  });

  it("el detalle responde 404 si el pedido no existe", async () => {
    state.detail.mockResolvedValueOnce(null);
    const { GET } = await import("@/app/api/admin/orders/[id]/route");
    const response = await GET(new Request("http://localhost"), { params: Promise.resolve({ id: "x" }) });
    expect(response.status).toBe(404);
    expect(state.requirements).toEqual([{ module: "orders" }]);
  });
});
