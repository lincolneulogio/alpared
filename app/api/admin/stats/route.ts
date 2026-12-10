import { inArray } from "drizzle-orm";
import { z } from "zod";

import { requireSiteStaff } from "@/lib/admin/server-auth";
import { summarizeSales, type AnalyticsOrder, type SalesPeriod } from "@/components/admin/data";
import { db } from "@/lib/db";
import { orderItems, orders } from "@/lib/db/schema/orders";

const periodSchema = z.enum(["Día", "Semana", "Mes", "Año"]);

export async function GET(request: Request) {
  const authError = await requireSiteStaff({ permission: "analytics.view" });
  if (authError) return authError;

  const url = new URL(request.url);
  const periodResult = periodSchema.safeParse(url.searchParams.get("period") ?? "Mes");
  if (!periodResult.success) {
    return Response.json({ error: "El periodo no es válido." }, { status: 400 });
  }
  const period: SalesPeriod = periodResult.data;
  const category = url.searchParams.get("category")?.trim() || "Todas";

  const orderRows = await db
    .select({
      id: orders.id,
      createdAt: orders.createdAt,
      status: orders.status,
      paymentStatus: orders.paymentStatus,
      paymentMethod: orders.paymentMethod,
      shippingMethod: orders.shippingMethod,
      shippingDepartment: orders.shippingDepartment,
      shippingProvince: orders.shippingProvince,
      shippingDistrict: orders.shippingDistrict,
      totalCents: orders.totalCents,
      discountCents: orders.discountCents,
    })
    .from(orders);

  const orderIds = orderRows.map((order) => order.id);
  const itemRows = orderIds.length
    ? await db
        .select({
          orderId: orderItems.orderId,
          productId: orderItems.productId,
          productName: orderItems.productName,
          quantity: orderItems.quantity,
          lineTotalCents: orderItems.lineTotalCents,
          categorySlug: orderItems.categorySlug,
          supplierUnitCostCents: orderItems.supplierUnitCostCents,
        })
        .from(orderItems)
        .where(inArray(orderItems.orderId, orderIds))
    : [];

  const linesByOrder = new Map<string, AnalyticsOrder["lines"]>();
  for (const item of itemRows) {
    const lines = linesByOrder.get(item.orderId) ?? [];
    lines.push({
      productId: item.productId,
      productName: item.productName,
      qty: item.quantity,
      lineTotalCents: item.lineTotalCents,
      categorySlug: item.categorySlug,
      supplierUnitCostCents: item.supplierUnitCostCents,
    });
    linesByOrder.set(item.orderId, lines);
  }

  const analyticsOrders: AnalyticsOrder[] = orderRows.map((order) => ({
    dateISO: order.createdAt.toISOString().slice(0, 10),
    status: order.status,
    paymentStatus: order.paymentStatus,
    payment: order.paymentMethod,
    shippingMethod: order.shippingMethod,
    shippingDepartment: order.shippingDepartment,
    shippingProvince: order.shippingProvince,
    shippingDistrict: order.shippingDistrict,
    totalCents: order.totalCents,
    discountCents: order.discountCents,
    lines: linesByOrder.get(order.id) ?? [],
  }));

  return Response.json(summarizeSales(analyticsOrders, period, category));
}
