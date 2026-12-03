import "server-only";

import { eq } from "drizzle-orm";

import { inventorySettings } from "@/lib/db/schema/inventory";
import type { DbTransaction } from "@/lib/orders/db-transaction";
import type { LowStockChange, StockShortage } from "@/lib/orders/inventory";
import { sendConfiguredAdminAlert } from "@/lib/site/alerts";

const DEFAULT_MIN_STOCK = 7;

/** Umbral de stock bajo configurado en Inventario. */
export async function minStockOf(tx: DbTransaction): Promise<number> {
  const [threshold] = await tx
    .select({ minStock: inventorySettings.minStock })
    .from(inventorySettings)
    .where(eq(inventorySettings.id, "default"))
    .limit(1);
  return threshold?.minStock ?? DEFAULT_MIN_STOCK;
}

export async function notifyLowStock(changes: LowStockChange[]): Promise<void> {
  if (changes.length === 0) return;
  await sendConfiguredAdminAlert(
    "stock",
    "Alerta de stock bajo",
    changes.map(({ name, stock }) => `${name}: quedan ${stock} unidades.`).join("\n"),
  );
}

/** Avisa de unidades pagadas que el inventario no cubría y hay que abastecer. */
export async function notifyStockShortages(orderNumber: string, shortages: StockShortage[]): Promise<void> {
  if (shortages.length === 0) return;
  await sendConfiguredAdminAlert(
    "stock",
    `Stock insuficiente en el pedido ${orderNumber}`,
    [
      `El pago del pedido ${orderNumber} se confirmó, pero el inventario no cubría todas las unidades:`,
      ...shortages.map(({ name, missing }) => `${name}: faltan ${missing} unidades.`),
      "Abastécelas con el proveedor antes de enviar el pedido.",
    ].join("\n"),
  );
}
