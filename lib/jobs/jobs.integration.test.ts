import { beforeEach, describe, expect, it, vi } from "vitest";
import { eq } from "drizzle-orm";
import { ulid } from "ulid";

/** Tareas programadas contra Postgres real (PGlite). Los correos y alertas se simulan. */
const mail = vi.hoisted(() => ({ reminder: vi.fn(), expired: vi.fn(), alert: vi.fn(), send: vi.fn() }));

vi.mock("@/lib/env", async () => ({ env: (await import("@/lib/testing/integration-env")).TEST_ENV }));
vi.mock("@/lib/db", async () => ({ db: await (await import("@/lib/testing/integration-db")).createIntegrationDb() }));
vi.mock("@/lib/orders/customer-mail", () => ({ sendDepositReminderEmail: mail.reminder, sendOrderExpiredEmail: mail.expired }));
vi.mock("@/lib/site/alerts", () => ({ sendConfiguredAdminAlert: mail.alert }));
vi.mock("@/lib/email", () => ({ sendEmail: mail.send, createAuthEmailHtml: async () => "<p></p>" }));

const { db } = await import("@/lib/db");
const { auditLog } = await import("@/lib/db/schema/audit");
const { session } = await import("@/lib/db/schema/auth");
const { products, stockAlerts } = await import("@/lib/db/schema/catalog");
const { orders } = await import("@/lib/db/schema/orders");
const { createOrder } = await import("@/lib/orders/create-order");
const { seedCatalog } = await import("@/lib/testing/seed");
const { DEFAULT_WHOLESALE_POLICY } = await import("@/lib/checkout/wholesale");
const { runPaymentReminders } = await import("./payment-reminders");
const { runStockAlerts } = await import("./stock-alerts");
const { runCleanup } = await import("./cleanup");

const HOUR = 3_600_000;

async function confirmedOrder(hoursAgo: number, changes: Partial<typeof orders.$inferInsert> = {}) {
  const seed = await seedCatalog(db);
  const created = await createOrder({
    input: {
      lines: [{ productId: seed.productId, qty: 1 }],
      buyer: { name: "Cliente", email: seed.email, phone: "987654321", dni: "", documentKind: "boleta", ruc: "", businessName: "" },
      shipping: { department: "Cusco", province: "Cusco", district: "Cusco", address: "Av. Sol 1", method: "nacional" },
      payment: "yape", paymentReference: "", acceptedTerms: true,
    },
    userId: seed.userId, ipHash: null, wholesale: DEFAULT_WHOLESALE_POLICY,
  });
  await db.update(orders).set({ sourcingStatus: "confirmado", sourcingConfirmedAt: new Date(Date.now() - hoursAgo * HOUR), ...changes })
    .where(eq(orders.id, created.id));
  return created.id;
}
const read = async (id: string) => (await db.select().from(orders).where(eq(orders.id, id)))[0];

beforeEach(() => {
  for (const fn of Object.values(mail)) fn.mockReset();
});

describe("recordatorios del adelanto", () => {
  it("envía el recordatorio una sola vez aunque la tarea se repita", async () => {
    const id = await confirmedOrder(25);
    await runPaymentReminders();
    await runPaymentReminders();
    expect((await read(id)).depositRemindersSent).toBe(1);
    expect(mail.reminder.mock.calls.filter(([order]) => order.accessPath === `/mi-cuenta/pedidos/${id}`)).toHaveLength(1);
  });

  it("cancela la solicitud vencida, deja auditoría y avisa al cliente y al equipo", async () => {
    const id = await confirmedOrder(73, { depositRemindersSent: 2 });
    await runPaymentReminders();
    const order = await read(id);
    expect(order.status).toBe("cancelado");
    expect(mail.expired).toHaveBeenCalledWith(expect.objectContaining({ number: order.number }));
    expect(mail.alert).toHaveBeenCalled();
    const audits = await db.select().from(auditLog).where(eq(auditLog.module, "Pedidos"));
    expect(audits.some((entry) => entry.action.includes(order.number) && entry.actorId === null)).toBe(true);
  });

  it("no toca pedidos con pago informado", async () => {
    const id = await confirmedOrder(80, { paymentReference: "OP-1" });
    await runPaymentReminders();
    expect(await read(id)).toMatchObject({ status: "pendiente", depositRemindersSent: 0 });
  });
});

describe("avisos de reposición", () => {
  it("avisa una sola vez cuando el artículo vuelve a estar disponible", async () => {
    const { productId } = await seedCatalog(db, { availability: "disponible", stock: 0 });
    await db.insert(stockAlerts).values({ id: ulid(), productId, email: "espera@example.com" });

    expect((await runStockAlerts()).notified).toBe(0);
    await db.update(products).set({ stock: 3 }).where(eq(products.id, productId));
    expect((await runStockAlerts()).notified).toBe(1);
    expect((await runStockAlerts()).notified).toBe(0);
    expect(mail.send).toHaveBeenCalledTimes(1);
  });

  it("si el correo falla, lo reintenta en la siguiente ejecución", async () => {
    const { productId } = await seedCatalog(db, { availability: "disponible", stock: 2 });
    const id = ulid();
    await db.insert(stockAlerts).values({ id, productId, email: "reintento@example.com" });
    mail.send.mockRejectedValueOnce(new Error("smtp caído"));
    const first = await runStockAlerts();
    expect(first.failed).toBeGreaterThanOrEqual(1);
    expect((await db.select().from(stockAlerts).where(eq(stockAlerts.id, id)))[0].notifiedAt).toBeNull();
    await runStockAlerts();
    expect((await db.select().from(stockAlerts).where(eq(stockAlerts.id, id)))[0].notifiedAt).not.toBeNull();
  });
});

describe("limpieza", () => {
  it("borra sesiones vencidas y conserva las vigentes", async () => {
    const { userId } = await seedCatalog(db);
    const now = new Date();
    await db.insert(session).values([
      { id: ulid(), userId, token: ulid(), expiresAt: new Date(now.getTime() - HOUR), createdAt: now, updatedAt: now },
      { id: ulid(), userId, token: ulid(), expiresAt: new Date(now.getTime() + HOUR), createdAt: now, updatedAt: now },
    ]);
    const result = await runCleanup(now);
    expect(result.sessions).toBeGreaterThanOrEqual(1);
    expect(await db.select().from(session).where(eq(session.userId, userId))).toHaveLength(1);
  });
});
