import { getSiteStaffSession } from "@/lib/admin/server-auth";
import { orderErrorResponse } from "@/lib/admin/orders/common";
import { confirmSourcing, getSourcingOverview } from "@/lib/admin/orders/sourcing";
import { sourcingConfirmationInput, supplierPaymentInput } from "@/lib/admin/orders/sourcing-schemas";
import { registerSupplierPayment } from "@/lib/admin/orders/supplier-payments";
import { sendAvailabilityConfirmedEmail } from "@/lib/orders/customer-mail";
import { invalidInput } from "@/lib/validations/errors";

/**
 * Abastecimiento de pedidos bajo pedido:
 * - GET: líneas con productor y costo sugeridos.
 * - POST: confirmación con los productores.
 * - PATCH: pagos al productor (anticipo y saldo).
 */

const ACCESS = { permission: "orders.sourcing" } as const;
type RouteContext = { params: Promise<{ id: string }> };

function domainError(error: unknown): Response {
  const response = orderErrorResponse(error);
  if (response) return response;
  throw error;
}

const notFound = () => Response.json({ error: "Pedido no encontrado" }, { status: 404 });

export async function GET(_request: Request, { params }: RouteContext): Promise<Response> {
  const { error } = await getSiteStaffSession(ACCESS);
  if (error) return error;
  const overview = await getSourcingOverview((await params).id);
  if (!overview) return notFound();
  return Response.json(overview, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request, { params }: RouteContext): Promise<Response> {
  const { session, error } = await getSiteStaffSession(ACCESS);
  if (error) return error;
  const parsed = sourcingConfirmationInput.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return invalidInput(parsed.error);
  const { id } = await params;

  let confirmed: Awaited<ReturnType<typeof confirmSourcing>>;
  try {
    confirmed = await confirmSourcing(id, parsed.data, { id: session.user.id, name: session.user.name });
  } catch (cause) {
    return domainError(cause);
  }
  if (!confirmed) return notFound();

  await sendAvailabilityConfirmedEmail({
    number: confirmed.number,
    buyerName: confirmed.buyerName,
    buyerEmail: confirmed.buyerEmail,
    totalCents: confirmed.totalCents,
    paymentStatus: confirmed.paymentStatus,
    depositCents: confirmed.depositCents,
    accessPath: `/mi-cuenta/pedidos/${id}`,
  });
  return Response.json({ ok: true });
}

export async function PATCH(request: Request, { params }: RouteContext): Promise<Response> {
  const { session, error } = await getSiteStaffSession(ACCESS);
  if (error) return error;
  const parsed = supplierPaymentInput.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return invalidInput(parsed.error);
  const { id } = await params;

  try {
    const found = await registerSupplierPayment(id, parsed.data, { id: session.user.id, name: session.user.name });
    if (!found) return notFound();
  } catch (cause) {
    return domainError(cause);
  }
  return Response.json({ ok: true });
}
