import { eq } from "drizzle-orm";
import { UTApi } from "uploadthing/server";

import { getSiteStaffSession } from "@/lib/admin/server-auth";
import { db } from "@/lib/db";
import { orders } from "@/lib/db/schema/orders";
import { logger } from "@/lib/logger";

const utapi = new UTApi({ defaultKeyType: "customId" });

/** Abre la captura de pago del cliente con un enlace firmado de corta duración. */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { error } = await getSiteStaffSession({ permission: "payments.receipts" });
  if (error) return error;
  const { id } = await params;
  const [order] = await db.select({ key: orders.paymentReceiptKey }).from(orders).where(eq(orders.id, id)).limit(1);
  if (!order?.key) return Response.json({ error: "El pedido no tiene captura de pago." }, { status: 404 });

  try {
    const { ufsUrl } = await utapi.generateSignedURL(order.key, { expiresIn: "10m" });
    return new Response(null, { status: 302, headers: { Location: ufsUrl, "Cache-Control": "no-store" } });
  } catch (cause) {
    logger.error("No se pudo firmar la captura de pago", { orderId: id, cause: cause instanceof Error ? cause.message : String(cause) });
    return Response.json({ error: "No se pudo abrir la captura. Inténtalo de nuevo." }, { status: 502 });
  }
}
