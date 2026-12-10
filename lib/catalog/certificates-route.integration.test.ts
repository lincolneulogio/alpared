import { beforeEach, describe, expect, it, vi } from "vitest";
import { eq } from "drizzle-orm";

/** API de certificados contra Postgres real (PGlite); UploadThing y la sesión se simulan. */
const state = vi.hoisted(() => ({ actor: { id: "", name: "" }, authorized: true, deleteFiles: vi.fn() }));

vi.mock("@/lib/env", async () => ({ env: (await import("@/lib/testing/integration-env")).TEST_ENV }));
vi.mock("@/lib/db", async () => ({ db: await (await import("@/lib/testing/integration-db")).createIntegrationDb() }));
vi.mock("uploadthing/server", () => ({ UTApi: class { deleteFiles = state.deleteFiles; } }));
vi.mock("@/lib/admin/server-auth", () => ({
  getSiteStaffSession: async () => state.authorized
    ? { error: null, session: { user: state.actor } }
    : { error: Response.json({ error: "No autorizado" }, { status: 403 }), session: null },
}));

const { db } = await import("@/lib/db");
const { auditLog } = await import("@/lib/db/schema/audit");
const { productCertificates } = await import("@/lib/db/schema/catalog");
const { seedCatalog, seedStaff } = await import("@/lib/testing/seed");
const { GET, POST, DELETE } = await import("@/app/api/admin/catalog/products/[id]/certificates/route");

state.actor = await seedStaff(db);

const params = (id: string) => ({ params: Promise.resolve({ id }) });
const post = (id: string, body: unknown) =>
  POST(new Request("http://localhost/x", { method: "POST", body: JSON.stringify(body) }), params(id));

function validBody(productId: string) {
  return { name: "Certificado sanitario 2026", type: "sanidad", fileKey: `product-certificates/${productId}/a1.pdf`, url: "https://app1.ufs.sh/f/abc" };
}

beforeEach(() => {
  state.authorized = true;
  state.deleteFiles.mockReset().mockResolvedValue({ success: true });
});

describe("certificados de producto", () => {
  it("publica un certificado, lo lista y deja auditoría", async () => {
    const { productId } = await seedCatalog(db);
    const created = await post(productId, validBody(productId));
    expect(created.status).toBe(201);

    const list = await (await GET(new Request("http://localhost/x"), params(productId))).json();
    expect(list).toEqual([expect.objectContaining({ name: "Certificado sanitario 2026", type: "sanidad" })]);
    const audits = await db.select().from(auditLog).where(eq(auditLog.actorId, state.actor.id));
    expect(audits.some((entry) => entry.action.includes("Certificado sanitario 2026"))).toBe(true);
  });

  it("rechaza archivos de otro artículo o fuera de UploadThing", async () => {
    const { productId } = await seedCatalog(db);
    const other = await seedCatalog(db);
    expect((await post(productId, validBody(other.productId))).status).toBe(400);
    expect((await post(productId, { ...validBody(productId), url: "https://evil.com/f/x" })).status).toBe(400);
    expect((await post(productId, { ...validBody(productId), type: "falso" })).status).toBe(400);
    expect(await db.select().from(productCertificates).where(eq(productCertificates.productId, productId))).toEqual([]);
  });

  it("quita el certificado y borra su archivo", async () => {
    const { productId } = await seedCatalog(db);
    const created = await (await post(productId, validBody(productId))).json();
    const removed = await DELETE(new Request(`http://localhost/x?certificateId=${created.id}`), params(productId));
    expect(removed.status).toBe(200);
    expect(state.deleteFiles).toHaveBeenCalledWith(`product-certificates/${productId}/a1.pdf`);
    expect(await db.select().from(productCertificates).where(eq(productCertificates.id, created.id))).toEqual([]);
  });

  it("no permite quitar un certificado desde otro artículo", async () => {
    const { productId } = await seedCatalog(db);
    const other = await seedCatalog(db);
    const created = await (await post(productId, validBody(productId))).json();
    const response = await DELETE(new Request(`http://localhost/x?certificateId=${created.id}`), params(other.productId));
    expect(response.status).toBe(404);
    expect(state.deleteFiles).not.toHaveBeenCalled();
  });

  it("exige permisos del módulo de catálogo", async () => {
    state.authorized = false;
    const { productId } = await seedCatalog(db);
    expect((await post(productId, validBody(productId))).status).toBe(403);
  });
});
