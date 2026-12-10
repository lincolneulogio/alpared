import { eq } from "drizzle-orm";
import { UTApi } from "uploadthing/server";
import { z } from "zod";

import { requireCustomerSession } from "@/app/api/account/auth";
import { db } from "@/lib/db";
import { orders } from "@/lib/db/schema/orders";
import { logger } from "@/lib/logger";
import { acceptsPaymentProof, isCustomerReceiptKeyFor } from "@/lib/orders/payment-proof";
import { invalidInput } from "@/lib/validations/errors";

const utapi = new UTApi({ defaultKeyType: "customId" });

const input = z.object({
  reference: z.string().trim().min(1).max(120),
  receiptKey: z.string().trim().min(1).max(400).optional(),
}).strict();

type Outcome = { status: 200; replacedKey: string | null } | { status: 400 | 404 | 409 };

const OUTCOME_ERRORS = {
  400: "El comprobante no corresponde a este pedido.",
  404: "Pedido no encontrado.",
  409: "Este pedido no admite una referencia de pago.",
} as const;

/** El cliente informa el pago por Yape o transferencia: número de operación y, si quiere, la captura. */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { session, error } = await requireCustomerSession();
  if (error) return error;
  const parsed = input.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return invalidInput(parsed.error);
  const { id } = await params;
  const { reference, receiptKey } = parsed.data;

  const outcome = await db.transaction(async (tx): Promise<Outcome> => {
    const [order] = await tx.select().from(orders).where(eq(orders.id, id)).for("update").limit(1);
    if (!order || order.userId !== session.user.id) return { status: 404 };
    if (!acceptsPaymentProof(order)) return { status: 409 };
    if (receiptKey && !isCustomerReceiptKeyFor(receiptKey, id)) return { status: 400 };
    await tx.update(orders)
      .set({ paymentReference: reference, ...(receiptKey ? { paymentReceiptKey: receiptKey } : {}) })
      .where(eq(orders.id, id));
    const replacedKey = receiptKey && order.paymentReceiptKey && order.paymentReceiptKey !== receiptKey ? order.paymentReceiptKey : null;
    return { status: 200, replacedKey };
  });

  if (outcome.status !== 200) return Response.json({ error: OUTCOME_ERRORS[outcome.status] }, { status: outcome.status });

  if (outcome.replacedKey) {
    // La captura anterior ya no se usa; si no se puede borrar, queda privada e inaccesible.
    await utapi.deleteFiles(outcome.replacedKey).catch((cause: unknown) => {
      logger.error("No se pudo borrar la captura de pago reemplazada", { orderId: id, cause: cause instanceof Error ? cause.message : String(cause) });
    });
  }
  return Response.json({ ok: true });
}
