import "server-only";

import { and, asc, eq, gte, inArray, sql } from "drizzle-orm";
import { ulid } from "ulid";

import { stockTake } from "@/lib/checkout/stock-policy";
import { productVariants, products } from "@/lib/db/schema/catalog";
import { inventoryMovements } from "@/lib/db/schema/inventory";
import { orderItems, orders } from "@/lib/db/schema/orders";
import type { DbTransaction } from "@/lib/orders/db-transaction";
import { OrderOperationError } from "@/lib/orders/order-rules";

export { OrderOperationError };

export class InsufficientStockError extends Error {
  constructor(readonly productName: string) {
    super(`Stock insuficiente para ${productName}.`);
    this.name = "InsufficientStockError";
  }
}


export interface LowStockChange {
  name: string;
  stock: number;
}

export interface StockShortage {
  name: string;
  missing: number;
}

export interface StockCommitResult {
  committed: boolean;
  lowStock: LowStockChange[];
  /** Unidades vendidas que el inventario no cubría (solo en modo tolerante). */
  shortages: StockShortage[];
}

export interface StockCommitOptions {
  /**
   * Descuenta lo que haya en vez de fallar cuando falta stock. Se usa en los
   * pedidos bajo pedido, cuyo pago ya pudo cobrarse: el faltante se abastece
   * con el proveedor y se informa al equipo.
   */
  allowShortage?: boolean;
}

async function lockOrder(tx: DbTransaction, orderId: string) {
  const [order] = await tx
    .select({
      id: orders.id,
      number: orders.number,
      inventoryCommitted: orders.inventoryCommitted,
      sourcingStatus: orders.sourcingStatus,
    })
    .from(orders)
    .where(eq(orders.id, orderId))
    .for("update")
    .limit(1);
  return order ?? null;
}

async function orderLines(tx: DbTransaction, orderId: string) {
  return tx
    .select({
      productId: orderItems.productId,
      variantId: orderItems.variantId,
      productName: orderItems.productName,
      quantity: orderItems.quantity,
      availability: orderItems.availability,
    })
    .from(orderItems)
    .where(eq(orderItems.orderId, orderId))
    .orderBy(asc(orderItems.productId));
}

export async function commitOrderInventory(
  tx: DbTransaction,
  orderId: string,
  actor: string,
  minStock: number,
  options: StockCommitOptions = {},
): Promise<StockCommitResult> {
  const order = await lockOrder(tx, orderId);
  if (!order) throw new OrderOperationError("Pedido no encontrado", 404);
  if (order.inventoryCommitted) return { committed: false, lowStock: [], shortages: [] };

  const items = await orderLines(tx, orderId);
  const createdAt = new Date();
  const lowStock: LowStockChange[] = [];
  const shortages: StockShortage[] = [];
  const movements = [];

  for (const item of items) {
    if (item.availability === "bajo-pedido") continue;

    const taken = options.allowShortage
      ? await takeAvailableStock(tx, item)
      : await takeExactStock(tx, item);
    if (taken.shortage > 0) shortages.push({ name: item.productName, missing: taken.shortage });
    if (taken.take === 0) continue;

    const previous = taken.stock + taken.take;
    if (previous > minStock && taken.stock <= minStock) {
      lowStock.push({ name: item.productName, stock: taken.stock });
    }

    movements.push({
      id: ulid(),
      productId: item.productId,
      variantId: item.variantId,
      productName: item.productName,
      orderId,
      type: "salida" as const,
      quantity: -taken.take,
      reason: `Pago confirmado del pedido ${order.number}`,
      createdBy: actor,
      createdAt,
    });
  }

  if (movements.length > 0) {
    await tx.insert(inventoryMovements).values(movements);
  }
  await tx.update(orders).set({ inventoryCommitted: true }).where(eq(orders.id, orderId));
  return { committed: true, lowStock, shortages };
}

type OrderLine = Awaited<ReturnType<typeof orderLines>>[number];

interface TakenStock {
  take: number;
  shortage: number;
  /** Stock que queda después de descontar. */
  stock: number;
}

/** Descuenta la cantidad exacta o falla si no alcanza el stock. */
async function takeExactStock(tx: DbTransaction, item: OrderLine): Promise<TakenStock> {
  const [updated] = item.variantId
    ? await tx
        .update(productVariants)
        .set({ stock: sql`${productVariants.stock} - ${item.quantity}` })
        .where(and(eq(productVariants.id, item.variantId), gte(productVariants.stock, item.quantity)))
        .returning({ stock: productVariants.stock })
    : await tx
        .update(products)
        .set({ stock: sql`${products.stock} - ${item.quantity}` })
        .where(and(eq(products.id, item.productId), gte(products.stock, item.quantity)))
        .returning({ stock: products.stock });

  if (!updated) throw new InsufficientStockError(item.productName);
  return { take: item.quantity, shortage: 0, stock: updated.stock };
}

/** Descuenta hasta el stock disponible, sin dejarlo en negativo. */
async function takeAvailableStock(tx: DbTransaction, item: OrderLine): Promise<TakenStock> {
  const [row] = item.variantId
    ? await tx.select({ stock: productVariants.stock }).from(productVariants)
        .where(eq(productVariants.id, item.variantId)).for("update").limit(1)
    : await tx.select({ stock: products.stock }).from(products)
        .where(eq(products.id, item.productId)).for("update").limit(1);
  const current = row?.stock ?? 0;
  const { take, shortage } = stockTake(current, item.quantity);
  if (take > 0) {
    if (item.variantId) {
      await tx.update(productVariants).set({ stock: sql`${productVariants.stock} - ${take}` })
        .where(eq(productVariants.id, item.variantId));
    } else {
      await tx.update(products).set({ stock: sql`${products.stock} - ${take}` })
        .where(eq(products.id, item.productId));
    }
  }
  return { take, shortage, stock: current - take };
}

export async function releaseOrderInventory(
  tx: DbTransaction,
  orderId: string,
  actor: string,
  reason: string,
): Promise<boolean> {
  const order = await lockOrder(tx, orderId);
  if (!order?.inventoryCommitted) return false;

  const items = order.sourcingStatus === null
    ? (await orderLines(tx, orderId)).filter((item) => item.availability !== "bajo-pedido")
    : await committedLines(tx, orderId);
  const createdAt = new Date();
  const movements = [];

  for (const item of items) {
    if (item.quantity <= 0) continue;
    if (item.variantId) {
      await tx
        .update(productVariants)
        .set({ stock: sql`${productVariants.stock} + ${item.quantity}` })
        .where(eq(productVariants.id, item.variantId));
    } else {
      await tx
        .update(products)
        .set({ stock: sql`${products.stock} + ${item.quantity}` })
        .where(eq(products.id, item.productId));
    }

    movements.push({
      id: ulid(),
      productId: item.productId,
      variantId: item.variantId,
      productName: item.productName,
      orderId,
      type: "entrada" as const,
      quantity: item.quantity,
      reason: `${reason} · ${order.number}`,
      createdBy: actor,
      createdAt,
    });
  }

  if (movements.length > 0) {
    await tx.insert(inventoryMovements).values(movements);
  }
  await tx.update(orders).set({ inventoryCommitted: false }).where(eq(orders.id, orderId));
  return true;
}

/**
 * Unidades que el pedido tiene descontadas según sus movimientos de
 * inventario. En los pedidos bajo pedido el descuento puede ser parcial, así
 * que solo se devuelve lo que realmente salió.
 */
async function committedLines(tx: DbTransaction, orderId: string) {
  const rows = await tx
    .select({
      productId: inventoryMovements.productId,
      variantId: inventoryMovements.variantId,
      productName: sql<string>`max(${inventoryMovements.productName})`,
      net: sql<number>`coalesce(sum(${inventoryMovements.quantity}), 0)::integer`,
    })
    .from(inventoryMovements)
    .where(and(
      eq(inventoryMovements.orderId, orderId),
      inArray(inventoryMovements.type, ["salida", "entrada"]),
    ))
    .groupBy(inventoryMovements.productId, inventoryMovements.variantId)
    .orderBy(asc(inventoryMovements.productId));
  return rows.map((row) => ({
    productId: row.productId,
    variantId: row.variantId,
    productName: row.productName,
    quantity: -Number(row.net),
  }));
}
