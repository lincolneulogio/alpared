import { createHash, randomBytes } from "node:crypto";
import { after } from "next/server";

import { requireCustomerSession } from "@/app/api/account/auth";
import { getStoreSettings } from "@/lib/site/queries";
import { notifyAdminNewOrder } from "@/lib/orders/admin-mail";
import { sendOrderReceivedEmail } from "@/lib/orders/customer-mail";
import { culqiConfigured } from "@/lib/payments/culqi";
import { CheckoutRateLimitError, checkoutIpHash, clientIp } from "@/lib/orders/checkout-guard";
import { orderInput, type OrderInput } from "@/lib/orders/checkout-input";
import { checkoutReceipt, type CheckoutReceipt } from "@/lib/orders/checkout-receipt";
import { createOrder } from "@/lib/orders/create-order";
import { CheckoutError } from "@/lib/orders/order-pricing";
import type { StoreSettings } from "@/lib/site/types";
import { invalidInput } from "@/lib/validations/errors";

/** Reglas de la solicitud que dependen de la cuenta y de la configuración de la tienda. */
function checkoutPolicyError(input: OrderInput, accountEmail: string, settings: StoreSettings): Response | null {
  const reject = (error: string, status = 400) => Response.json({ error }, { status });
  if (input.buyer.email.toLowerCase() !== accountEmail.toLowerCase()) return reject("Usa el correo de tu cuenta para registrar el pedido.");
  if (input.shipping.method !== "nacional") return reject("La entrega se coordina en la dirección indicada.");
  if (input.payment === "efectivo") return reject("El adelanto debe pagarse antes de la compra al productor. Elige otro método.");
  if (input.paymentReference) return reject("No realices el pago hasta que confirmemos la disponibilidad.");
  if (!settings.paymentMethods[input.payment]) return reject("El método de pago seleccionado no está disponible");
  if (input.payment === "tarjeta" && !culqiConfigured()) {
    return reject("El pago con tarjeta no está configurado. Falta la llave secreta de Culqi.", 503);
  }
  return null;
}

async function sendOrderEmails(order: CheckoutReceipt): Promise<void> {
  await notifyAdminNewOrder({
    id: order.id,
    number: order.number,
    date: order.date,
    buyer: order.buyer,
    shipping: order.shipping,
    payment: order.payment,
    paymentReference: order.paymentReference,
    lines: order.lines.map((line) => ({
      name: line.product.name,
      categoryLabel: line.product.categoryLabel,
      quantity: line.qty,
      lineTotal: line.lineTotal,
    })),
    subtotal: order.subtotal,
    discount: order.discount,
    shippingCost: order.shippingCost,
    igv: order.igv,
    total: order.total,
  });
  await sendOrderReceivedEmail({
    number: order.number,
    buyerName: order.buyer.name,
    buyerEmail: order.buyer.email,
    totalCents: order.amountCents,
    paymentStatus: order.paymentStatus,
    depositCents: Math.round(order.deposit * 100),
    accessPath: `/mi-cuenta/pedidos/${encodeURIComponent(order.id)}`,
  });
}

export async function POST(request: Request) {
  const { session, error: sessionError } = await requireCustomerSession();
  if (sessionError) return sessionError;
  const parsed = orderInput.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return invalidInput(parsed.error);

  const input = parsed.data;
  const settings = await getStoreSettings();
  const policyError = checkoutPolicyError(input, session.user.email, settings);
  if (policyError) return policyError;

  const accessToken = randomBytes(32).toString("base64url");
  const ip = clientIp(request);

  try {
    const created = await createOrder({
      input,
      userId: session.user.id,
      ipHash: ip ? checkoutIpHash(ip) : null,
      confirmationTokenHash: createHash("sha256").update(accessToken).digest("hex"),
      wholesale: settings.wholesale,
    });
    const order = checkoutReceipt(created, input, accessToken);
    after(() => sendOrderEmails(order));
    return Response.json(order, { status: 201 });
  } catch (error) {
    if (error instanceof CheckoutRateLimitError) {
      return Response.json({ error: error.message }, { status: 429, headers: { "Retry-After": "900" } });
    }
    if (error instanceof CheckoutError) {
      return Response.json({ error: error.message }, { status: error.statusCode });
    }
    throw error;
  }
}
