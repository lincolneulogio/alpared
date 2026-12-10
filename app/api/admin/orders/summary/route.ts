import { requireSiteStaff } from "@/lib/admin/server-auth";
import { getOrderSummary } from "@/lib/admin/orders/summary";

/** Contadores de pedidos para Dashboard, Envíos y avisos; se calculan en la base. */
export async function GET(): Promise<Response> {
  const authError = await requireSiteStaff({ module: "orders" });
  if (authError) return authError;
  return Response.json(await getOrderSummary(), { headers: { "Cache-Control": "no-store" } });
}
