import { getSiteStaffSession } from "@/lib/admin/server-auth";
import { getSupplierStatement } from "@/lib/admin/suppliers/statement-query";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { error } = await getSiteStaffSession({ permission: ["suppliers.view", "suppliers.update"] });
  if (error) return error;
  const { id } = await params;
  const statement = await getSupplierStatement(id);
  if (!statement) return Response.json({ error: "Proveedor no encontrado" }, { status: 404 });
  return Response.json(statement, { headers: { "Cache-Control": "no-store" } });
}
