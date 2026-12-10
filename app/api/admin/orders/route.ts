import { getSiteStaffSession, requireSiteStaff } from "@/lib/admin/server-auth";
import { orderErrorResponse } from "@/lib/admin/orders/common";
import { listOrdersPage } from "@/lib/admin/orders/list";
import { adminOrderListQuery } from "@/lib/admin/orders/list-query";
import { dispatchPatchEffects, patchOrder } from "@/lib/admin/orders/patch";
import { orderPatchInput, statusInput } from "@/lib/admin/orders/schemas";
import { changeOrderStatus } from "@/lib/admin/orders/status";
import { notifyLowStock } from "@/lib/orders/stock-alerts";
import { invalidInput } from "@/lib/validations/errors";

const ACCESS = { module: "orders" } as const;

/** Listado paginado y filtrado en la base: ?page=&pageSize=&q=&status=&stages=… */
export async function GET(request: Request) {
  const authError = await requireSiteStaff(ACCESS);
  if (authError) return authError;

  const params = Object.fromEntries(new URL(request.url).searchParams);
  const parsed = adminOrderListQuery.safeParse(params);
  if (!parsed.success) return invalidInput(parsed.error);

  return Response.json(await listOrdersPage(parsed.data), { headers: { "Cache-Control": "no-store" } });
}

export async function PUT(request: Request) {
  const access = await getSiteStaffSession(ACCESS);
  if (access.error) return access.error;
  const actor = { id: access.session.user.id, name: access.session.user.name || access.session.user.email };

  const parsed = statusInput.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return invalidInput(parsed.error);
  }

  try {
    const updated = await changeOrderStatus(parsed.data, actor);
    if (!updated?.order) return Response.json({ error: "Pedido no encontrado" }, { status: 404 });
    await notifyLowStock(updated.lowStock);
    return Response.json(updated.order);
  } catch (error) {
    const response = orderErrorResponse(error);
    if (response) return response;
    throw error;
  }
}

export async function PATCH(request: Request) {
  const access = await getSiteStaffSession(ACCESS);
  if (access.error) return access.error;
  const actor = { id: access.session.user.id, name: access.session.user.name || access.session.user.email };

  const parsed = orderPatchInput.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return invalidInput(parsed.error);
  }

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
