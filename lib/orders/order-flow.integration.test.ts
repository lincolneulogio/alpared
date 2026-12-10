import { beforeEach, describe, expect, it, vi } from "vitest";
import { eq } from "drizzle-orm";
import { ulid } from "ulid";

/**
 * Integración contra Postgres real (PGlite con las migraciones de drizzle/):
 * crear pedido → confirmar el adelanto → reembolsar. Solo se simulan los
 * efectos externos (correo, alertas, almacenamiento de archivos).
 */
vi.mock("@/lib/env", async () => ({ env: (await import("@/lib/testing/integration-env")).TEST_ENV }));
vi.mock("@/lib/db", async () => ({ db: await (await import("@/lib/testing/integration-db")).createIntegrationDb() }));
vi.mock("@/lib/site/alerts", () => ({ sendConfiguredAdminAlert: vi.fn() }));
vi.mock("@/lib/orders/customer-mail", () => ({
  sendPaymentResultEmail: vi.fn(),
  sendBalanceReceivedEmail: vi.fn(),
  sendShipmentEmail: vi.fn(),
}));

const { db } = await import("@/lib/db");
const { auditLog } = await import("@/lib/db/schema/audit");
const { userNotifications } = await import("@/lib/db/schema/account");
const { orderItems, orders } = await import("@/lib/db/schema/orders");
const { createOrder } = await import("@/lib/orders/create-order");
const { CheckoutError } = await import("@/lib/orders/order-pricing");
const { CheckoutRateLimitError } = await import("@/lib/orders/checkout-guard");
const { patchOrder } = await import("@/lib/admin/orders/patch");
const { OrderOperationError } = await import("@/lib/orders/order-rules");
const { seedCatalog, seedStaff } = await import("@/lib/testing/seed");
const { DEFAULT_WHOLESALE_POLICY } = await import("@/lib/checkout/wholesale");

const actor = await seedStaff(db);

function orderRequest(email: string, productId: string, qty = 2) {
  return {
    lines: [{ productId, qty }],
    buyer: { name: "Cliente Prueba", email, phone: "987654321", dni: "", documentKind: "boleta" as const, ruc: "", businessName: "" },
    shipping: { department: "Cusco", province: "Cusco", district: "Cusco", address: "Av. Principal 123", method: "nacional" as const },
    payment: "yape" as const,
    paymentReference: "",
    acceptedTerms: true as const,
  };
}

async function placeOrder(qty = 2) {
  const seed = await seedCatalog(db);
  const created = await createOrder({
    input: orderRequest(seed.email, seed.productId, qty),
    userId: seed.userId,
    ipHash: null,
    confirmationTokenHash: ulid(),
    wholesale: DEFAULT_WHOLESALE_POLICY,
  });
  return { seed, created };
}

/** El equipo confirmó disponibilidad y costo con el productor (paso de abastecimiento). */
async function confirmAvailability(orderId: string, reference = "YAPE-0001") {
  await db.update(orders).set({ sourcingStatus: "confirmado", paymentReference: reference }).where(eq(orders.id, orderId));
  await db.update(orderItems).set({ supplierUnitCostCents: 40_000 }).where(eq(orderItems.orderId, orderId));
}

async function readOrder(orderId: string) {
  const [order] = await db.select().from(orders).where(eq(orders.id, orderId));
  return order;
}

describe("crear pedido", () => {
  it("guarda pedido, líneas, totales con adelanto del 50 % y avisa al cliente", async () => {
    const { seed, created } = await placeOrder(3);

    const order = await readOrder(created.id);
    expect(order).toMatchObject({
      userId: seed.userId,
      status: "pendiente",
      paymentStatus: "pendiente",
      sourcingStatus: "pendiente",
      subtotalCents: 150_000,
      totalCents: 150_000,
      depositCents: 75_000,
      igvCents: 0,
    });
    const items = await db.select().from(orderItems).where(eq(orderItems.orderId, created.id));
    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({ productId: seed.productId, quantity: 3, unitPriceCents: 50_000, lineTotalCents: 150_000 });
    const notices = await db.select().from(userNotifications).where(eq(userNotifications.userId, seed.userId));
    expect(notices.map((notice) => notice.title)).toEqual(["Pedido recibido"]);
  });

  it("rechaza artículos inactivos sin dejar nada guardado", async () => {
    const seed = await seedCatalog(db, { isActive: false });
    const attempt = createOrder({
      input: orderRequest(seed.email, seed.productId),
      userId: seed.userId,
      ipHash: null,
      confirmationTokenHash: ulid(),
      wholesale: DEFAULT_WHOLESALE_POLICY,
    });
    await expect(attempt).rejects.toBeInstanceOf(CheckoutError);
    expect(await db.select().from(orders).where(eq(orders.userId, seed.userId))).toHaveLength(0);
  });

  it("limita los pedidos seguidos con el mismo correo", async () => {
    const seed = await seedCatalog(db);
    const place = () => createOrder({
      input: orderRequest(seed.email, seed.productId),
      userId: seed.userId,
      ipHash: null,
      confirmationTokenHash: ulid(),
      wholesale: DEFAULT_WHOLESALE_POLICY,
    });
    // En NODE_ENV=test rige el límite de desarrollo: 25 pedidos por correo en 15 minutos.
    for (let index = 0; index < 25; index += 1) await place();
    await expect(place()).rejects.toBeInstanceOf(CheckoutRateLimitError);
  });
});

describe("confirmar pago", () => {
  it("no confirma el adelanto antes de confirmar la disponibilidad", async () => {
    const { created } = await placeOrder();
    const attempt = patchOrder({ id: created.id, payment: { status: "confirmado", reference: "YAPE-0001" } }, actor);
    await expect(attempt).rejects.toBeInstanceOf(OrderOperationError);
    expect((await readOrder(created.id)).paymentStatus).toBe("pendiente");
  });

  it("confirma el adelanto, avanza el pedido y deja auditoría", async () => {
    const { seed, created } = await placeOrder();
    await confirmAvailability(created.id);

    const outcome = await patchOrder({ id: created.id, payment: { status: "confirmado" } }, actor);

    expect(outcome.effects.paymentStatusChanged).toBe(true);
    const order = await readOrder(created.id);
    expect(order).toMatchObject({ status: "confirmado", paymentStatus: "confirmado", paymentReference: "YAPE-0001" });
    expect(order.paidAt).toBeInstanceOf(Date);
    const audit = await db.select().from(auditLog).where(eq(auditLog.actorId, actor.id));
    expect(audit.some((entry) => entry.action.includes(created.number) && entry.action.includes("«confirmado»"))).toBe(true);
    const notices = await db.select().from(userNotifications).where(eq(userNotifications.userId, seed.userId));
    expect(notices.map((notice) => notice.title)).toContain("Pago actualizado");
  });
});

describe("reembolsar", () => {
  beforeEach(() => vi.clearAllMocks());

  it("exige el motivo y cancela el pedido al reembolsar", async () => {
    const { created } = await placeOrder();
    await confirmAvailability(created.id);
    await patchOrder({ id: created.id, payment: { status: "confirmado" } }, actor);

    await expect(patchOrder({ id: created.id, payment: { status: "reembolso" } }, actor)).rejects.toBeInstanceOf(OrderOperationError);

    await patchOrder({ id: created.id, payment: { status: "reembolso", refundReason: "El productor no tiene stock" } }, actor);
    expect(await readOrder(created.id)).toMatchObject({
      status: "cancelado",
      paymentStatus: "reembolso",
      paymentRejectReason: "El productor no tiene stock",
    });
  });

  it("pide confirmar que AlpaRed asume lo ya pagado a productores", async () => {
    const { created } = await placeOrder();
    await confirmAvailability(created.id);
    await patchOrder({ id: created.id, payment: { status: "confirmado" } }, actor);
    await db.update(orderItems).set({ supplierPurchasedAt: new Date() }).where(eq(orderItems.orderId, created.id));

    const refund = { status: "reembolso" as const, refundReason: "Cliente desiste" };
    await expect(patchOrder({ id: created.id, payment: refund }, actor)).rejects.toThrow(/Confirma que AlpaRed asume/);
    expect((await readOrder(created.id)).paymentStatus).toBe("confirmado");

    await patchOrder({ id: created.id, payment: { ...refund, acknowledgeSupplierPayments: true } }, actor);
    expect((await readOrder(created.id)).paymentStatus).toBe("reembolso");
    const audit = await db.select().from(auditLog).where(eq(auditLog.actorId, actor.id));
    expect(audit.some((entry) => entry.action.includes("asumidos por AlpaRed"))).toBe(true);
  });
});
