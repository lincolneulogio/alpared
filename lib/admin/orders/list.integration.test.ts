import { beforeAll, describe, expect, it, vi } from "vitest";
import { inArray } from "drizzle-orm";

import { orderItems, orders } from "@/lib/db/schema/orders";
import { pipelineStage, type PipelineStage } from "@/lib/orders/pipeline";

/**
 * Listado y resumen de pedidos contra Postgres real (PGlite con las
 * migraciones del repo): paginación, filtros, búsqueda y la traducción a SQL
 * de las etapas, que debe coincidir con `pipelineStage`.
 */
vi.mock("@/lib/db", async () => {
  const { createIntegrationDb } = await import("@/lib/testing/integration-db");
  return { db: await createIntegrationDb() };
});

type OrderInsert = typeof orders.$inferInsert;
type LineState = { purchased?: boolean; balancePaid?: boolean };

const PAID = new Date("2026-01-10T00:00:00Z");
let sequence = 0;

interface Scenario {
  name: string;
  /** `paidTwoPart`: abastecimiento y adelanto confirmados, con adelanto del 50 %. */
  order: Partial<OrderInsert> & { paidTwoPart?: boolean };
  lines: LineState[];
  expected: PipelineStage;
}

/** Un escenario por rama de `pipelineStage`, más casos límite. */
const RAW_SCENARIOS: Scenario[] = [
  { name: "cancelado", order: { status: "cancelado", sourcingStatus: "pendiente" }, lines: [{}], expected: "cancelado" },
  { name: "por confirmar", order: { sourcingStatus: "pendiente" }, lines: [{}], expected: "por-confirmar" },
  { name: "adelanto pendiente", order: { sourcingStatus: "confirmado" }, lines: [{}], expected: "adelanto-pendiente" },
  { name: "referencia vacía", order: { sourcingStatus: "confirmado", paymentReference: "" }, lines: [{}], expected: "adelanto-pendiente" },
  { name: "adelanto con referencia", order: { sourcingStatus: "confirmado", paymentReference: "OP-1" }, lines: [{}], expected: "adelanto-por-verificar" },
  { name: "tarjeta en revisión", order: { sourcingStatus: "confirmado", cardAttemptStatus: "revision" }, lines: [{}], expected: "adelanto-por-verificar" },
  { name: "pago rechazado", order: { sourcingStatus: "confirmado", paymentStatus: "rechazado" }, lines: [{}], expected: "adelanto-pendiente" },
  { name: "antiguo sin abastecimiento", order: { sourcingStatus: null, paymentStatus: "confirmado", status: "preparando" }, lines: [{}], expected: "preparacion" },
  { name: "antiguo entregado", order: { sourcingStatus: null, paymentStatus: "confirmado", status: "entregado" }, lines: [{}], expected: "cerrado" },
  { name: "anticipo al productor", order: { paidTwoPart: true }, lines: [{ purchased: true }, {}], expected: "anticipo-productor" },
  { name: "preparación", order: { paidTwoPart: true, status: "preparando" }, lines: [{ purchased: true }], expected: "preparacion" },
  { name: "en transporte", order: { paidTwoPart: true, status: "en-camino" }, lines: [{ purchased: true }], expected: "en-transporte" },
  { name: "saldo al productor", order: { paidTwoPart: true, status: "entregado", balanceStatus: "confirmado" }, lines: [{ purchased: true, balancePaid: true }, { purchased: true }], expected: "saldo-productor" },
  { name: "cerrado", order: { paidTwoPart: true, status: "entregado", balanceStatus: "confirmado" }, lines: [{ purchased: true, balancePaid: true }], expected: "cerrado" },
  { name: "pago único entregado", order: { sourcingStatus: "confirmado", paymentStatus: "confirmado", depositCents: null, status: "entregado" }, lines: [{ purchased: true }], expected: "cerrado" },
  { name: "sin líneas", order: { paidTwoPart: true, status: "en-camino" }, lines: [], expected: "en-transporte" },
];

const SCENARIOS = RAW_SCENARIOS.map((scenario) => {
  const { paidTwoPart, ...order } = scenario.order;
  return {
    ...scenario,
    order: paidTwoPart
      ? { sourcingStatus: "confirmado", paymentStatus: "confirmado", depositCents: 50_000, ...order } satisfies Partial<OrderInsert>
      : order,
  };
});

async function insertOrder(order: Partial<OrderInsert>, lines: LineState[]): Promise<string> {
  const { db } = await import("@/lib/db");
  sequence += 1;
  const id = `ord-${String(sequence).padStart(3, "0")}`;
  await db.insert(orders).values({
    id,
    number: `AR-${String(sequence).padStart(4, "0")}`,
    buyerName: `Cliente ${sequence}`,
    buyerEmail: `c${sequence}@example.com`,
    buyerPhone: "999999999",
    shippingDepartment: "Puno",
    shippingProvince: "Puno",
    shippingDistrict: "Puno",
    shippingAddress: "Jr. Lima 1",
    shippingMethod: "nacional",
    paymentMethod: "transferencia",
    subtotalCents: 100_000,
    shippingCents: 0,
    totalCents: 100_000,
    createdAt: new Date(Date.UTC(2026, 0, 1, 0, sequence)),
    ...order,
  });
  for (const [index, line] of lines.entries()) {
    await db.insert(orderItems).values({
      id: `${id}-l${index}`, orderId: id, productId: "p", productName: "Ovino", productSlug: "ovino", productDescription: "",
      categorySlug: "ovinos", categoryName: "Ovinos", imageSrc: "/x.jpg", availability: "bajo-pedido", type: "animal-vivo",
      quantity: 1, unitPriceCents: 100_000, lineTotalCents: 100_000,
      supplierPurchasedAt: line.purchased ? PAID : null,
      supplierBalancePaidAt: line.balancePaid ? PAID : null,
    });
  }
  return id;
}

const scenarioIds = new Map<string, string>();

beforeAll(async () => {
  for (const scenario of SCENARIOS) scenarioIds.set(scenario.name, await insertOrder(scenario.order, scenario.lines));
}, 60_000);

describe("etapa del pedido en SQL", () => {
  it("coincide con pipelineStage en cada escenario", async () => {
    const { db } = await import("@/lib/db");
    const { pipelineStageSql } = await import("@/lib/admin/orders/stage-sql");
    const { getOrderForAdmin } = await import("@/lib/admin/orders/list");
    const ids = [...scenarioIds.values()];
    const rows = await db.select({ id: orders.id, stage: pipelineStageSql }).from(orders).where(inArray(orders.id, ids));
    const sqlStage = new Map(rows.map((row) => [row.id, row.stage]));

    for (const scenario of SCENARIOS) {
      const id = scenarioIds.get(scenario.name) ?? "";
      const order = await getOrderForAdmin(id);
      expect(order, scenario.name).not.toBeNull();
      const jsStage = pipelineStage(order!);
      expect({ name: scenario.name, js: jsStage, sql: sqlStage.get(id) })
        .toEqual({ name: scenario.name, js: scenario.expected, sql: scenario.expected });
    }
  });
});

describe("listOrdersPage", () => {
  it("pagina en la base y devuelve el total filtrado", async () => {
    const { listOrdersPage } = await import("@/lib/admin/orders/list");
    const base = { sort: "createdAt", dir: "desc" } as const;
    const first = await listOrdersPage({ ...base, page: 1, pageSize: 5 });
    const second = await listOrdersPage({ ...base, page: 2, pageSize: 5 });
    expect(first.total).toBe(SCENARIOS.length);
    expect(first.items).toHaveLength(5);
    expect(second.items[0]?.number).not.toBe(first.items[4]?.number);
    expect(first.items[0]!.dateISO >= first.items[4]!.dateISO).toBe(true);
  });

  it("filtra por etapa, estado y excluye cancelados", async () => {
    const { listOrdersPage } = await import("@/lib/admin/orders/list");
    const base = { page: 1, pageSize: 50, sort: "createdAt", dir: "desc" } as const;
    const stage = await listOrdersPage({ ...base, stages: ["adelanto-por-verificar"] });
    expect(stage.total).toBe(2);
    expect(stage.items.every((order) => pipelineStage(order) === "adelanto-por-verificar")).toBe(true);
    const cancelled = await listOrdersPage({ ...base, status: "cancelado" });
    expect(cancelled.total).toBe(1);
    const active = await listOrdersPage({ ...base, excludeCancelled: true });
    expect(active.total).toBe(SCENARIOS.length - 1);
  });

  it("busca por número sin interpretar comodines", async () => {
    const { listOrdersPage } = await import("@/lib/admin/orders/list");
    const base = { page: 1, pageSize: 50, sort: "createdAt", dir: "desc" } as const;
    expect((await listOrdersPage({ ...base, q: "#AR-0003" })).items.map((order) => order.number)).toEqual(["AR-0003"]);
    expect((await listOrdersPage({ ...base, q: "%" })).total).toBe(0);
  });

  it("trae solo las líneas de cada pedido", async () => {
    const { getOrderForAdmin } = await import("@/lib/admin/orders/list");
    const order = await getOrderForAdmin(scenarioIds.get("saldo al productor") ?? "");
    expect(order?.lines).toHaveLength(2);
    expect(await getOrderForAdmin("no-existe")).toBeNull();
  });
});

describe("getOrderSummary", () => {
  it("cuenta por estado, etapa y envío, y suma saldos por cobrar", async () => {
    const { getOrderSummary } = await import("@/lib/admin/orders/summary");
    const summary = await getOrderSummary(3);
    expect(summary.total).toBe(SCENARIOS.length);
    expect(summary.byStatus.cancelado).toBe(1);
    expect(summary.byShipment.pendiente).toBe(SCENARIOS.length - 1);
    for (const scenario of new Set(SCENARIOS.map(({ expected }) => expected))) {
      expect(summary.byStage[scenario], scenario).toBe(SCENARIOS.filter(({ expected }) => expected === scenario).length);
    }
    // Adelanto confirmado y saldo pendiente: anticipo, preparación, transporte y "sin líneas" (S/ 500 cada uno).
    expect(summary.receivable).toEqual({ amount: 2_000, orders: 4 });
    expect(summary.recent).toHaveLength(3);
  });
});
