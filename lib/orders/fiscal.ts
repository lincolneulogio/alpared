import "server-only";

import { eq } from "drizzle-orm";

import { fiscalSeries } from "@/lib/db/schema/commerce";
import { orders } from "@/lib/db/schema/orders";
import type { DbTransaction } from "@/lib/orders/db-transaction";
import { splitInclusiveIgv } from "@/lib/checkout/tax";
import { getStoreSettings } from "@/lib/site/queries";

export async function issueFiscalDocument(tx: DbTransaction, orderId: string) {
  const [order] = await tx.select().from(orders).where(eq(orders.id, orderId)).limit(1);
  if (!order || order.fiscalNumber !== null) return order ?? null;

  const settings = await getStoreSettings();
  const series = order.documentKind === "factura" ? settings.facturaSeries : settings.boletaSeries;
  await tx.insert(fiscalSeries).values({ series, nextNumber: 1 }).onConflictDoNothing({ target: fiscalSeries.series });

  const [counter] = await tx
    .select()
    .from(fiscalSeries)
    .where(eq(fiscalSeries.series, series))
    .for("update")
    .limit(1);
  if (!counter) return order;

  await tx
    .update(fiscalSeries)
    .set({ nextNumber: counter.nextNumber + 1 })
    .where(eq(fiscalSeries.series, series));

  const split = splitInclusiveIgv(order.totalCents);
  const [updated] = await tx
    .update(orders)
    .set({
      fiscalSeries: series,
      fiscalNumber: counter.nextNumber,
      taxBaseCents: split.baseCents,
      igvCents: split.igvCents,
    })
    .where(eq(orders.id, orderId))
    .returning();
  return updated ?? null;
}
