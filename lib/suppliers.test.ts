import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  authorize: vi.fn(),
  transaction: vi.fn(),
}));

vi.mock("@/lib/admin/server-auth", () => ({ getSiteStaffSession: mocks.authorize }));
vi.mock("@/lib/db", () => ({ db: { transaction: mocks.transaction } }));

import { POST, PUT } from "@/app/api/admin/suppliers/route";

function request(data: unknown) {
  return new Request("http://localhost/api/admin/suppliers", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(data),
  });
}

const valid = { name: "Productor de Pasco", phone: "", email: "", location: "", notes: "", isActive: true };

beforeEach(() => {
  vi.resetAllMocks();
});

describe("gestión interna de proveedores", () => {
  it("rechaza escritura cuando falta permiso y no accede a la base", async () => {
    mocks.authorize.mockResolvedValue({ session: null, error: Response.json({ error: "No autorizado" }, { status: 403 }) });
    const response = await POST(request(valid));
    expect(response.status).toBe(403);
    expect(mocks.authorize).toHaveBeenCalledWith({ permission: "suppliers.create" });
    expect(mocks.transaction).not.toHaveBeenCalled();
  });

  it("rechaza datos inválidos antes de escribir", async () => {
    mocks.authorize.mockResolvedValue({ session: { user: { id: "1", name: "Admin" } }, error: null });
    const response = await POST(request({ ...valid, email: "correo inválido" }));
    expect(response.status).toBe(400);
    expect(mocks.transaction).not.toHaveBeenCalled();
  });

  it("devuelve 404 al editar un proveedor inexistente", async () => {
    mocks.authorize.mockResolvedValue({ session: { user: { id: "1", name: "Admin" } }, error: null });
    mocks.transaction.mockResolvedValue(null);
    const response = await PUT(request({ ...valid, id: "missing" }));
    expect(response.status).toBe(404);
  });

  it("registra proveedor y auditoría en la misma transacción", async () => {
    mocks.authorize.mockResolvedValue({ session: { user: { id: "1", name: "Admin" } }, error: null });
    const auditValues = vi.fn().mockResolvedValue(undefined);
    const insert = vi.fn()
      .mockReturnValueOnce({ values: () => ({ returning: async () => [{ id: "supplier", ...valid }] }) })
      .mockReturnValueOnce({ values: auditValues });
    mocks.transaction.mockImplementation(async (run) => run({ insert }));

    const response = await POST(request(valid));
    expect(response.status).toBe(201);
    expect(insert).toHaveBeenCalledTimes(2);
    expect(auditValues).toHaveBeenCalledWith(expect.objectContaining({ actorId: "1", module: "Proveedores" }));
  });
});
