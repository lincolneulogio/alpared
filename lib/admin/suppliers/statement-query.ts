import "server-only";

import { and, eq, isNotNull } from "drizzle-orm";

import { db } from "@/lib/db";
import { orderItems, orders } from "@/lib/db/schema/orders";
import { suppliers } from "@/lib/db/schema/suppliers";
import { buildSupplierStatement, type SupplierStatement } from "./statement";

export interface SupplierStatementResponse extends SupplierStatement {
  supplier: { id: string; name: string };
}

/** Estado de cuenta del proveedor a partir de las líneas que se le asignaron al confirmar la disponibilidad. */
export async function getSupplierStatement(supplierId: string): Promise<SupplierStatementResponse | null> {
  const [supplier] = await db.select({ id: suppliers.id, name: suppliers.name }).from(suppliers).where(eq(suppliers.id, supplierId)).limit(1);
  if (!supplier) return null;

  const rows = await db
    .select({
      itemId: orderItems.id,
      orderId: orders.id,
      orderNumber: orders.number,
      orderStatus: orders.status,
      orderDate: orders.createdAt,
      productName: orderItems.productName,
      quantity: orderItems.quantity,
      unitCostCents: orderItems.supplierUnitCostCents,
      depositCents: orders.depositCents,
      advancePaidAt: orderItems.supplierPurchasedAt,
      balancePaidAt: orderItems.supplierBalancePaidAt,
    })
    .from(orderItems)
    .innerJoin(orders, eq(orderItems.orderId, orders.id))
    .where(and(eq(orderItems.supplierId, supplierId), isNotNull(orderItems.supplierUnitCostCents)));

  const statement = buildSupplierStatement(rows.map((row) => ({ ...row, unitCostCents: row.unitCostCents ?? 0 })));
  return { supplier, ...statement };
}
