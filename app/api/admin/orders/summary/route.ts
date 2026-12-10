import { requireSiteStaff } from "@/lib/admin/server-auth";
import { getOrderSummary } from "@/lib/admin/orders/summary";

/** Contadores de pedidos para Dashboard, Envíos y avisos; se calculan en la base. */
export async function GET(request?: Request): Promise<Response> {
  const scope = request && new URL(request.url).searchParams.get("scope") === "shipping" ? "shipping" : "orders";
  const authError = await requireSiteStaff({ permission: scope === "shipping" ? "shipping.view" : "orders.view" });
  if (authError) return authError;
  const summary = await getOrderSummary(scope === "shipping" ? 0 : 5);
  return Response.json(scope === "shipping" ? {
    ...summary,
    total: 0,
    byStatus: { pendiente: 0, confirmado: 0, preparando: 0, "en-camino": 0, entregado: 0, cancelado: 0 },
    byStage: Object.fromEntries(Object.keys(summary.byStage).map((key) => [key, 0])),
    receivable: { amount: 0, orders: 0 },
    recent: [],
  } : summary, { headers: { "Cache-Control": "no-store" } });
}
