import { describe, expect, it, vi } from "vitest";
import { eq } from "drizzle-orm";

vi.mock("@/lib/env", async () => ({ env: (await import("@/lib/testing/integration-env")).TEST_ENV }));
vi.mock("@/lib/db", async () => ({ db: await (await import("@/lib/testing/integration-db")).createIntegrationDb() }));
vi.mock("next/headers", () => ({ headers: async () => new Headers() }));
vi.mock("@/lib/auth", () => ({ auth: { api: { getSession: async () => null } } }));
vi.mock("@/lib/rate-limit", async (original) => ({ ...(await original<typeof import("@/lib/rate-limit")>()), enforceRateLimit: async () => null }));

const { db } = await import("@/lib/db");
const { products, stockAlerts } = await import("@/lib/db/schema/catalog");
const { seedCatalog } = await import("@/lib/testing/seed");
const { POST } = await import("@/app/api/catalog/products/[slug]/stock-alert/route");

const subscribe = (slug: string, email: string) =>
  POST(new Request("http://localhost/x", { method: "POST", body: JSON.stringify({ email }) }), { params: Promise.resolve({ slug }) });

async function slugOf(productId: string) {
  return (await db.select({ slug: products.slug }).from(products).where(eq(products.id, productId)))[0].slug;
}

describe("suscripción a avisos de reposición", () => {
  it("registra el correo una sola vez, sin distinguir mayúsculas", async () => {
    const { productId } = await seedCatalog(db, { availability: "disponible", stock: 0 });
    const slug = await slugOf(productId);
    expect((await subscribe(slug, "Cliente@Example.com")).status).toBe(201);
    expect((await subscribe(slug, "cliente@example.com ")).status).toBe(201);
    const rows = await db.select().from(stockAlerts).where(eq(stockAlerts.productId, productId));
    expect(rows).toHaveLength(1);
    expect(rows[0].email).toBe("cliente@example.com");
  });

  it("no registra avisos de artículos disponibles, inexistentes o con correo inválido", async () => {
    const { productId } = await seedCatalog(db, { availability: "bajo-pedido", stock: 0 });
    expect((await subscribe(await slugOf(productId), "a@example.com")).status).toBe(409);
    expect((await subscribe("no-existe", "a@example.com")).status).toBe(404);
    expect((await subscribe(await slugOf(productId), "no-es-correo")).status).toBe(400);
  });
});
