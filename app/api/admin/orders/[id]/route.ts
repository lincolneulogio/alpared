import { requireSiteStaff } from "@/lib/admin/server-auth";
import { getOrderForAdmin } from "@/lib/admin/orders/list";

/** Un pedido con sus líneas, para el detalle del panel. */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }): Promise<Response> {
  const authError = await requireSiteStaff({ permission: "orders.view" });
  if (authError) return authError;
  const order = await getOrderForAdmin((await params).id);
  if (!order) return Response.json({ error: "Pedido no encontrado" }, { status: 404 });
  return Response.json(order, { headers: { "Cache-Control": "no-store" } });
}
