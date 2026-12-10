import { beforeEach, describe, expect, it, vi } from "vitest";
import { eq } from "drizzle-orm";

/** El cliente informa su pago (referencia + captura) contra Postgres real (PGlite). */
const state = vi.hoisted(() => ({ userId: "", deleteFiles: vi.fn() }));

vi.mock("@/lib/env", async () => ({ env: (await import("@/lib/testing/integration-env")).TEST_ENV }));
vi.mock("@/lib/db", async () => ({ db: await (await import("@/lib/testing/integration-db")).createIntegrationDb() }));
vi.mock("uploadthing/server", () => ({ UTApi: class { deleteFiles = state.deleteFiles; } }));
vi.mock("@/app/api/account/auth", () => ({
  requireCustomerSession: async () => ({ session: { user: { id: state.userId } }, error: null }),
}));

const { db } = await import("@/lib/db");
const { orders } = await import("@/lib/db/schema/orders");
const { createOrder } = await import("@/lib/orders/create-order");
const { seedCatalog } = await import("@/lib/testing/seed");
const { DEFAULT_WHOLESALE_POLICY } = await import("@/lib/checkout/wholesale");
const { POST } = await import("@/app/api/orders/[id]/payment-reference/route");

async function payableOrder(paymentMethod: "yape" | "tarjeta" = "yape") {
  const seed = await seedCatalog(db);
  const created = await createOrder({
    input: {
      lines: [{ productId: seed.productId, qty: 1 }],
      buyer: { name: "Cliente", email: seed.email, phone: "987654321", dni: "", documentKind: "boleta", ruc: "", businessName: "" },
      shipping: { department: "Cusco", province: "Cusco", district: "Cusco", address: "Av. Sol 1", method: "nacional" },
      payment: paymentMethod,
      paymentReference: "",
      acceptedTerms: true,
    },
    userId: seed.userId,
    ipHash: null,
    wholesale: DEFAULT_WHOLESALE_POLICY,
  });
  await db.update(orders).set({ sourcingStatus: "confirmado" }).where(eq(orders.id, created.id));
  state.userId = seed.userId;
  return created.id;
}

const send = (orderId: string, body: unknown) =>
  POST(new Request("http://localhost/x", { method: "POST", body: JSON.stringify(body) }), { params: Promise.resolve({ id: orderId }) });
const read = async (orderId: string) => (await db.select().from(orders).where(eq(orders.id, orderId)))[0];

beforeEach(() => state.deleteFiles.mockReset().mockResolvedValue({ success: true }));

describe("pago informado por el cliente", () => {
  it("guarda la referencia y la captura del pedido", async () => {
    const id = await payableOrder();
    const key = `customer-payment-receipts/${id}/a.jpg`;
    expect((await send(id, { reference: "OP-123", receiptKey: key })).status).toBe(200);
    expect(await read(id)).toMatchObject({ paymentReference: "OP-123", paymentReceiptKey: key });
  });

  it("reemplaza la captura y borra la anterior", async () => {
    const id = await payableOrder();
    await send(id, { reference: "OP-1", receiptKey: `customer-payment-receipts/${id}/a.jpg` });
    await send(id, { reference: "OP-1", receiptKey: `customer-payment-receipts/${id}/b.jpg` });
    expect(state.deleteFiles).toHaveBeenCalledWith(`customer-payment-receipts/${id}/a.jpg`);
    expect((await read(id)).paymentReceiptKey).toBe(`customer-payment-receipts/${id}/b.jpg`);
  });

  it("mantiene la captura si solo se corrige la referencia", async () => {
    const id = await payableOrder();
    await send(id, { reference: "OP-1", receiptKey: `customer-payment-receipts/${id}/a.jpg` });
    await send(id, { reference: "OP-2" });
    expect(await read(id)).toMatchObject({ paymentReference: "OP-2", paymentReceiptKey: `customer-payment-receipts/${id}/a.jpg` });
    expect(state.deleteFiles).not.toHaveBeenCalled();
  });

  it("rechaza capturas de otro pedido", async () => {
    const id = await payableOrder();
    const other = await payableOrder();
    state.userId = (await read(id)).userId ?? "";
    expect((await send(id, { reference: "OP-1", receiptKey: `customer-payment-receipts/${other}/a.jpg` })).status).toBe(400);
    expect((await read(id)).paymentReceiptKey).toBeNull();
  });

  it("no admite pedidos de otro cliente ni pagos con tarjeta", async () => {
    const id = await payableOrder();
    state.userId = "otro-cliente";
    expect((await send(id, { reference: "OP-1" })).status).toBe(404);
    const card = await payableOrder("tarjeta");
    expect((await send(card, { reference: "OP-1" })).status).toBe(409);
  });
});
