import { getSiteStaffSession, requireSiteStaff } from "@/lib/admin/server-auth";
import { orderErrorResponse } from "@/lib/admin/orders/common";
import { listOrdersPage } from "@/lib/admin/orders/list";
import { adminOrderListQuery } from "@/lib/admin/orders/list-query";
import { dispatchPatchEffects, patchOrder } from "@/lib/admin/orders/patch";
import { orderPatchInput, statusInput } from "@/lib/admin/orders/schemas";
import { changeOrderStatus } from "@/lib/admin/orders/status";
import { invalidInput } from "@/lib/validations/errors";

const accessForScope = (scope: "orders" | "payments" | "shipping") => ({
  permission: scope === "payments" ? ["payments.view", "payments.update"] as const
    : scope === "shipping" ? ["shipping.view", "shipping.update"] as const
      : ["orders.view", "orders.update", "orders.sourcing"] as const,
});

/** Listado paginado y filtrado en la base: ?page=&pageSize=&q=&status=&stages=… */
export async function GET(request: Request) {
  const params = Object.fromEntries(new URL(request.url).searchParams);
  const parsed = adminOrderListQuery.safeParse(params);
  if (!parsed.success) return invalidInput(parsed.error);
  const authError = await requireSiteStaff(accessForScope(parsed.data.scope));
  if (authError) return authError;

  const { scope: _scope, ...query } = parsed.data;
  return Response.json(await listOrdersPage(query), { headers: { "Cache-Control": "no-store" } });
}

export async function PUT(request: Request) {
  const parsed = statusInput.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return invalidInput(parsed.error);
  }
  const access = await getSiteStaffSession({ permission: ["en-camino", "entregado"].includes(parsed.data.status) ? "shipping.update" : "orders.update" });
  if (access.error) return access.error;
  const actor = { id: access.session.user.id, name: access.session.user.name || access.session.user.email };

  try {
    const updated = await changeOrderStatus(parsed.data, actor);
    if (!updated) return Response.json({ error: "Pedido no encontrado" }, { status: 404 });
    return Response.json(updated);
  } catch (error) {
    const response = orderErrorResponse(error);
    if (response) return response;
    throw error;
  }
}

export async function PATCH(request: Request) {
  const parsed = orderPatchInput.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return invalidInput(parsed.error);
  }
  const permission = "payment" in parsed.data || "balance" in parsed.data || "balanceRevert" in parsed.data
    ? "payments.update"
    : "shipment" in parsed.data ? "shipping.update"
      : "logisticsCostCents" in parsed.data ? "finance.update" : "orders.update";
  const access = await getSiteStaffSession({ permission });
  if (access.error) return access.error;
  const actor = { id: access.session.user.id, name: access.session.user.name || access.session.user.email };

  let outcome: Awaited<ReturnType<typeof patchOrder>>;
  try {
    outcome = await patchOrder(parsed.data, actor);
  } catch (error) {
    const response = orderErrorResponse(error);
    if (response) return response;
    throw error;
  }

  if (!outcome.result) return Response.json({ error: "Pedido no encontrado" }, { status: 404 });
  await dispatchPatchEffects(parsed.data, outcome.effects);
  return Response.json(outcome.result);
}
