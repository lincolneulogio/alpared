import { beforeEach, describe, expect, it, vi } from "vitest";

import { SourcingRuleError } from "@/lib/orders/sourcing-rules";

/**
 * confirmSourcing con una base de datos simulada: verifica qué se escribe en
 * la transacción (líneas, pedido, auditoría y aviso al cliente).
 */
const state = vi.hoisted(() => ({
  order: null as Record<string, unknown> | null,
  lines: [] as Record<string, unknown>[],
  suppliers: [] as Record<string, unknown>[],
  updates: [] as { table: string; values: Record<string, unknown> }[],
  inserts: [] as { table: string; values: Record<string, unknown> }[],
}));

vi.mock("uploadthing/server", () => ({ UTApi: class { generateSignedURL = vi.fn(); } }));
vi.mock("@/lib/finance/store", () => ({ getFinanceSettings: async () => ({ logisticsPerAnimalCents: 0 }) }));
vi.mock("@/lib/logger", () => ({ logger: { error: vi.fn() } }));
vi.mock("@/lib/db", async () => {
  const { getTableName } = await import("drizzle-orm");
  const rowsFor = (table: string) => {
    if (table === "orders") return state.order ? [{ ...state.order }] : [];
    if (table === "order_items") return state.lines;
    return state.suppliers;
  };
  const select = () => ({
    from: (table: Parameters<typeof getTableName>[0]) => {
      const rows = rowsFor(getTableName(table));
      const result = Object.assign(Promise.resolve(rows), {
        for: () => Object.assign(Promise.resolve(rows), { limit: async () => rows }),
        limit: async () => rows,
      });
      return { where: () => result };
    },
  });
  const tx = {
    select,
    update: (table: Parameters<typeof getTableName>[0]) => ({
      set: (values: Record<string, unknown>) => ({
        where: async () => { state.updates.push({ table: getTableName(table), values }); },
      }),
    }),
    insert: (table: Parameters<typeof getTableName>[0]) => ({
      values: async (values: Record<string, unknown>) => { state.inserts.push({ table: getTableName(table), values }); },
    }),
  };
  return { db: { select, transaction: async (fn: (value: typeof tx) => Promise<unknown>) => fn(tx) } };
});

const actor = { id: "staff", name: "Equipo" };
const input = { lines: [{ itemId: "item-1", supplierId: "sup-1", unitCostCents: 100_000 }], logisticsCostCents: 5_000 };

beforeEach(() => {
  state.order = {
    id: "order", number: "#100", userId: "customer", status: "pendiente", paymentStatus: "pendiente",
    sourcingStatus: "pendiente", totalCents: 300_000,
  };
  state.lines = [{ id: "item-1", productId: "prod-1", quantity: 1 }];
  state.suppliers = [{ id: "sup-1", name: "Fundo Andino" }];
  state.updates = [];
  state.inserts = [];
});

describe("confirmSourcing", () => {
  it("copia productor y costo, confirma el pedido, audita y avisa al cliente", async () => {
    const { confirmSourcing } = await import("@/lib/admin/orders/sourcing");
    const confirmed = await confirmSourcing("order", input, actor);

    expect(confirmed?.number).toBe("#100");
    expect(state.updates).toContainEqual({
      table: "order_items",
      values: { supplierId: "sup-1", supplierName: "Fundo Andino", supplierUnitCostCents: 100_000 },
    });
    expect(state.updates).toContainEqual({ table: "orders", values: { sourcingStatus: "confirmado", sourcingConfirmedAt: expect.any(Date), depositRemindersSent: 0, logisticsCostCents: 5_000 } });
    const audit = state.inserts.find(({ table }) => table === "audit_log");
    expect(audit?.values).toMatchObject({ actorId: "staff", module: "Pedidos" });
    const notification = state.inserts.find(({ table }) => table === "user_notifications");
    expect(notification?.values).toMatchObject({ userId: "customer", orderId: "order", href: "/mi-cuenta/pedidos/order" });
  });

  it("devuelve null si el pedido no existe", async () => {
    state.order = null;
    const { confirmSourcing } = await import("@/lib/admin/orders/sourcing");
    await expect(confirmSourcing("order", input, actor)).resolves.toBeNull();
    expect(state.inserts).toHaveLength(0);
  });

  it("no avisa a nadie en pedidos de invitado", async () => {
    state.order = { ...state.order, userId: null };
    const { confirmSourcing } = await import("@/lib/admin/orders/sourcing");
    await confirmSourcing("order", input, actor);
    expect(state.inserts.map(({ table }) => table)).toEqual(["audit_log"]);
  });

  it.each([
    ["pedido ya confirmado", () => { state.order = { ...state.order, sourcingStatus: "confirmado" }; }],
    ["productor inactivo", () => { state.suppliers = []; }],
    ["anticipo mayor que el adelanto", () => { state.order = { ...state.order, totalCents: 80_000 }; }],
  ])("rechaza sin escribir nada: %s", async (_case, arrange) => {
    arrange();
    const { confirmSourcing } = await import("@/lib/admin/orders/sourcing");
    await expect(confirmSourcing("order", input, actor)).rejects.toBeInstanceOf(SourcingRuleError);
    expect(state.updates).toHaveLength(0);
    expect(state.inserts).toHaveLength(0);
  });
});
