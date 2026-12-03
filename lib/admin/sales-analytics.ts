import { marginRate, orderMargin } from "@/lib/orders/margin";
import {
  CATEGORY_LABELS,
  categoryLabel,
  nextPeriod,
  normalizeCategory,
  parseOrderDate,
  periodBuckets,
  periodLabel,
  startOfPeriod,
} from "@/lib/admin/sales-periods";
import type { AnalyticsOrder, SalesPeriod, SalesReport } from "@/lib/admin/sales-types";

export type { AnalyticsOrder, SalesPeriod, SalesReport } from "@/lib/admin/sales-types";

type OrderLines = AnalyticsOrder["lines"];

const PAYMENT_LABELS: Record<string, string> = {
  yape: "Yape",
  transferencia: "Transferencia",
  efectivo: "Efectivo",
  tarjeta: "Tarjeta",
};

const revenueForLines = (lines: OrderLines): number =>
  lines.reduce((total, line) => total + line.lineTotalCents / 100, 0);

const toPercent = (part: number, total: number): number =>
  total ? Math.round((part / total) * 1000) / 10 : 0;

export function getOrderCategories(orders: AnalyticsOrder[]): { value: string; label: string }[] {
  const slugs = new Set(orders.flatMap((order) => order.lines.map((line) => line.categorySlug)));
  return Object.keys(CATEGORY_LABELS).map((value) => ({ value, label: CATEGORY_LABELS[value] }))
    .concat([...slugs].filter((slug) => !(slug in CATEGORY_LABELS)).sort().map((value) => ({ value, label: categoryLabel(value) })));
}

export function getSalesAnalytics(orders: AnalyticsOrder[], period: SalesPeriod, category: string, now = new Date()) {
  const start = startOfPeriod(now, period);
  const end = nextPeriod(start, period);
  const selectedCategory = category === "Todas" ? null : normalizeCategory(category);
  const periodOrders = orders.flatMap((order) => {
    const date = parseOrderDate(order.dateISO);
    if (!date || date < start || date >= end) return [];
    const lines = selectedCategory
      ? order.lines.filter((line) => normalizeCategory(line.categorySlug) === selectedCategory)
      : order.lines;
    if (selectedCategory && lines.length === 0) return [];
    return [{ order, date, lines }];
  });
  const paidOrders = periodOrders.filter(
    ({ order }) => order.paymentStatus === "confirmado" && order.status !== "cancelado",
  );
  const revenue = paidOrders.reduce((total, { lines }) => total + revenueForLines(lines), 0);
  const collectedRevenue = selectedCategory
    ? null
    : paidOrders.reduce((total, { order }) => total + order.totalCents / 100, 0);
  const cancelled = periodOrders.filter(({ order }) => order.status === "cancelado").length;

  // Con filtro de categoría el descuento no se puede atribuir a sus líneas: se usa la venta bruta.
  let marginCents = 0;
  let marginRevenueCents = 0;
  let uncostedOrders = 0;
  for (const { order, lines } of paidOrders) {
    const margin = orderMargin(
      lines.map((line) => ({ ...line, supplierUnitCostCents: line.supplierUnitCostCents ?? null })),
      selectedCategory ? 0 : order.discountCents ?? 0,
    );
    if (margin.marginCents === null) {
      uncostedOrders += 1;
      continue;
    }
    marginCents += margin.marginCents;
    marginRevenueCents += margin.revenueCents;
  }

  const categoryTotals = new Map<string, number>();
  const productTotals = new Map<string, { name: string; quantity: number; revenue: number }>();
  for (const { lines } of paidOrders) {
    for (const line of lines) {
      const label = categoryLabel(line.categorySlug);
      categoryTotals.set(label, (categoryTotals.get(label) ?? 0) + line.lineTotalCents / 100);
      const product = productTotals.get(line.productId) ?? { name: line.productName, quantity: 0, revenue: 0 };
      product.quantity += line.qty;
      product.revenue += line.lineTotalCents / 100;
      productTotals.set(line.productId, product);
    }
  }
  const salesByCategory = [...categoryTotals.entries()]
    .map(([label, amount]) => ({ label, amount, value: toPercent(amount, revenue) }))
    .sort((a, b) => b.amount - a.amount);

  const paymentCounts = new Map<string, number>();
  for (const { order } of paidOrders) {
    paymentCounts.set(order.payment, (paymentCounts.get(order.payment) ?? 0) + 1);
  }
  const paymentMethods = [...paymentCounts.entries()]
    .map(([method, count]) => ({
      label: PAYMENT_LABELS[method] ?? method,
      value: toPercent(count, paidOrders.length),
    }))
    .sort((a, b) => b.value - a.value);

  const productSales = [...productTotals.entries()]
    .map(([id, product]) => ({ id, ...product }))
    .sort((a, b) => b.quantity - a.quantity || b.revenue - a.revenue);

  const salesByPeriod = periodBuckets(start, period).map((bucket) => ({
    label: bucket.label,
    value: paidOrders.reduce(
      (total, { date, lines }) => date >= bucket.start && date < bucket.end ? total + revenueForLines(lines) : total,
      0,
    ),
  }));

  return {
    periodOrders,
    paidOrders,
    revenue,
    collectedRevenue,
    cancelled,
    averageTicket: paidOrders.length ? revenue / paidOrders.length : 0,
    margin: marginCents / 100,
    marginRate: marginRate(marginCents, marginRevenueCents),
    uncostedOrders,
    salesByPeriod,
    salesByCategory,
    paymentMethods,
    productSales,
    dateLabel: periodLabel(start, end, period),
  };
}

export function summarizeSales(orders: AnalyticsOrder[], period: SalesPeriod, category: string): SalesReport {
  const analytics = getSalesAnalytics(orders, period, category);
  return {
    dateLabel: analytics.dateLabel,
    revenue: analytics.revenue,
    collectedRevenue: analytics.collectedRevenue,
    paidCount: analytics.paidOrders.length,
    cancelled: analytics.cancelled,
    averageTicket: analytics.averageTicket,
    margin: analytics.margin,
    marginRate: analytics.marginRate,
    uncostedOrders: analytics.uncostedOrders,
    salesByPeriod: analytics.salesByPeriod,
    salesByCategory: analytics.salesByCategory,
    paymentMethods: analytics.paymentMethods,
    productSales: analytics.productSales,
    categories: getOrderCategories(orders),
    mapPoints: analytics.paidOrders.map(({ order, lines }) => ({
      department: order.shippingDepartment,
      province: order.shippingProvince,
      district: order.shippingDistrict,
      revenue: revenueForLines(lines),
      pickup: order.shippingMethod === "recojo",
    })),
  };
}
