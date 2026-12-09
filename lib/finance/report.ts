import "server-only";

import { and, eq, gte, inArray, lt, ne } from "drizzle-orm";

import { db } from "@/lib/db";
import { orderItems, orders } from "@/lib/db/schema/orders";
import { totalFixedCostsCents, type FinanceSettings } from "@/lib/finance/settings";
import { incomeStatement, type IncomeStatement, type OrderEconomics } from "@/lib/finance/statement";
import { treasuryPosition, type TreasuryOrder, type TreasuryPosition } from "@/lib/finance/treasury";
import { balanceCents, firstChargeCents } from "@/lib/orders/payment-plan";

export interface FinanceReport {
  month: string;
  statement: IncomeStatement;
  treasury: TreasuryPosition;
}

/** Rango [inicio, fin) del mes "YYYY-MM" en hora de Lima (UTC-5, sin horario de verano). */
export function monthRange(month: string): { start: Date; end: Date } {
  const [year, monthIndex] = month.split("-").map(Number);
  const start = new Date(Date.UTC(year, monthIndex - 1, 1, 5));
  const end = new Date(Date.UTC(year, monthIndex, 1, 5));
  return { start, end };
}

type Item = typeof orderItems.$inferSelect;

async function itemsByOrder(orderIds: string[]): Promise<Map<string, Item[]>> {
  const map = new Map<string, Item[]>();
  if (orderIds.length === 0) return map;
  const rows = await db.select().from(orderItems).where(inArray(orderItems.orderId, orderIds));
  for (const row of rows) map.set(row.orderId, [...(map.get(row.orderId) ?? []), row]);
  return map;
}

function supplierCost(items: Item[]): number | null {
  let total = 0;
  for (const item of items) {
    if (item.supplierUnitCostCents === null) return null;
    total += item.supplierUnitCostCents * item.quantity;
  }
  return total;
}

/**
 * Las ventas del mes son los pedidos cuyo adelanto (o pago) se confirmó en
 * ese mes: desde ahí AlpaRed compra al productor y la operación es firme.
 */
export async function buildFinanceReport(month: string, settings: FinanceSettings): Promise<FinanceReport> {
  const { start, end } = monthRange(month);
  const sold = await db.select().from(orders).where(and(
    eq(orders.paymentStatus, "confirmado"),
    ne(orders.status, "cancelado"),
    gte(orders.paidAt, start),
    lt(orders.paidAt, end),
  ));
  const open = await db.select().from(orders).where(and(
    eq(orders.paymentStatus, "confirmado"),
    ne(orders.status, "cancelado"),
  ));
  const items = await itemsByOrder([...new Set([...sold, ...open].map((order) => order.id))]);

  const economics: OrderEconomics[] = sold.map((order) => {
    const lines = items.get(order.id) ?? [];
    return {
      animals: lines.reduce((sum, line) => sum + line.quantity, 0),
      revenueCents: order.totalCents,
      supplierCostCents: supplierCost(lines),
      logisticsCostCents: order.logisticsCostCents,
    };
  });
  const treasuryOrders: TreasuryOrder[] = open.map((order) => ({
    depositCents: firstChargeCents(order),
    depositConfirmed: true,
    balanceCents: balanceCents(order),
    balanceConfirmed: order.depositCents === null || order.balanceStatus === "confirmado",
    lines: (items.get(order.id) ?? []).map((line) => ({
      unitCostCents: order.sourcingStatus === null ? null : line.supplierUnitCostCents,
      quantity: line.quantity,
      advancePaid: Boolean(line.supplierPurchasedAt),
      balancePaid: Boolean(line.supplierBalancePaidAt),
    })),
  }));

  return {
    month,
    statement: incomeStatement(economics, {
      fixedCostsCents: totalFixedCostsCents(settings),
      logisticsPerAnimalCents: settings.logisticsPerAnimalCents,
      incomeTaxRate: settings.incomeTaxRate,
    }),
    treasury: treasuryPosition(treasuryOrders.filter((order) =>
      !order.balanceConfirmed || order.lines.some((line) => line.unitCostCents !== null && (!line.advancePaid || !line.balancePaid)))),
  };
}
