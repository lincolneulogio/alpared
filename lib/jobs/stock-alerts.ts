import "server-only";

import { and, eq, inArray, isNull } from "drizzle-orm";

import { isPurchasable } from "@/lib/catalog/stock-alerts";
import { db } from "@/lib/db";
import { products, stockAlerts } from "@/lib/db/schema/catalog";
import { createAuthEmailHtml, sendEmail } from "@/lib/email";
import { env } from "@/lib/env";
import { logger } from "@/lib/logger";

export interface StockAlertsResult {
  pending: number;
  notified: number;
  failed: number;
}

async function sendBackInStockEmail(email: string, product: { name: string; slug: string }): Promise<void> {
  const url = new URL(`/catalogo/${product.slug}`, env.NEXT_PUBLIC_APP_URL).toString();
  const message = `${product.name} vuelve a estar disponible en AlpaRed. Te avisamos porque lo pediste; las unidades se reservan al confirmar el pedido.`;
  await sendEmail({
    to: email,
    subject: `${product.name} ya está disponible`,
    text: `${message}\n\n${url}`,
    html: await createAuthEmailHtml({
      name: "",
      preheader: `${product.name} ya está disponible`,
      heading: "Volvió el artículo que esperabas",
      message,
      actionLabel: "Ver artículo",
      url,
      footer: "AlpaRed · Recibes este correo una sola vez porque pediste este aviso.",
    }),
  });
}

/** Avisa a quienes esperaban artículos que ya se pueden pedir; cada aviso se envía una sola vez. */
export async function runStockAlerts(): Promise<StockAlertsResult> {
  const pending = await db
    .select({
      id: stockAlerts.id, email: stockAlerts.email,
      name: products.name, slug: products.slug, isActive: products.isActive, availability: products.availability, stock: products.stock,
    })
    .from(stockAlerts)
    .innerJoin(products, eq(stockAlerts.productId, products.id))
    .where(isNull(stockAlerts.notifiedAt));

  const result: StockAlertsResult = { pending: pending.length, notified: 0, failed: 0 };
  const ready = pending.filter(isPurchasable);
  for (const alert of ready) {
    // Se reclama antes de enviar: si dos ejecuciones coinciden, solo una escribe.
    const [claimed] = await db.update(stockAlerts).set({ notifiedAt: new Date() })
      .where(and(eq(stockAlerts.id, alert.id), isNull(stockAlerts.notifiedAt)))
      .returning({ id: stockAlerts.id });
    if (!claimed) continue;
    try {
      await sendBackInStockEmail(alert.email, alert);
      result.notified += 1;
    } catch (cause) {
      result.failed += 1;
      // Se libera para reintentarlo en la próxima ejecución.
      await db.update(stockAlerts).set({ notifiedAt: null }).where(inArray(stockAlerts.id, [alert.id]));
      logger.error("No se pudo enviar el aviso de reposición", { alertId: alert.id, cause: cause instanceof Error ? cause.message : String(cause) });
    }
  }
  return result;
}
