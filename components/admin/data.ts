import {
  Bell,
  ClipboardList,
  FileQuestion,
  MailQuestion,
  Images,
  LayoutDashboard,
  LineChart,
  Package,
  Settings,
  Shapes,
  ShieldCheck,
  ShoppingBag,
  Truck,
  Users,
  Wallet,
  Warehouse,
  Globe,
  Star,
  type LucideIcon,
} from "lucide-react";
import type { UserRole } from "@/components/cuenta/SessionContext";
import { marginRate, orderMargin } from "@/lib/orders/margin";
import {
  DEFAULT_BANNERS,
  DEFAULT_FAQS,
  DEFAULT_SITE_CONTENT,
  DEFAULT_STORE_SETTINGS,
} from "@/lib/site/types";
export type { BannerItem, FaqItem, SiteContent, StoreSettings } from "@/lib/site/types";

/* ─── Menú lateral por secciones ─────────────────────────────── */
export interface AdminMenuItem {
  label: string;
  path: string;
  icon: LucideIcon;
  roles: UserRole[];
}

export interface AdminMenuSection {
  title: string;
  items: AdminMenuItem[];
}

export const ADMIN_MENU: AdminMenuSection[] = [
  {
    title: "General",
    items: [
      { label: "Dashboard", path: "", icon: LayoutDashboard, roles: ["ADMIN", "SUPERADMIN"] },
      { label: "Estadísticas", path: "/estadisticas", icon: LineChart, roles: ["ADMIN", "SUPERADMIN"] },
    ],
  },
  {
    title: "Comercial",
    items: [
      { label: "Catálogo", path: "/catalogo", icon: Package, roles: ["ADMIN", "SUPERADMIN"] },
      { label: "Categorías", path: "/categorias", icon: Shapes, roles: ["ADMIN", "SUPERADMIN"] },
      { label: "Inventario", path: "/inventario", icon: Warehouse, roles: ["ADMIN", "SUPERADMIN"] },
      { label: "Pedidos", path: "/pedidos", icon: ClipboardList, roles: ["ADMIN", "SUPERADMIN"] },
      { label: "Cupones", path: "/cupones", icon: Wallet, roles: ["ADMIN", "SUPERADMIN"] },
      { label: "Pagos", path: "/pagos", icon: Wallet, roles: ["ADMIN", "SUPERADMIN"] },
      { label: "Envíos", path: "/envios", icon: Truck, roles: ["ADMIN", "SUPERADMIN"] },
    ],
  },
  {
    title: "Relaciones",
    items: [
      { label: "Clientes", path: "/clientes", icon: ShoppingBag, roles: ["ADMIN", "SUPERADMIN"] },
      { label: "Proveedores", path: "/proveedores", icon: Users, roles: ["ADMIN", "SUPERADMIN"] },
      { label: "Consultas y newsletter", path: "/consultas", icon: MailQuestion, roles: ["ADMIN", "SUPERADMIN"] },
      { label: "Personal y usuarios", path: "/personal", icon: Users, roles: ["SUPERADMIN"] },
    ],
  },
  {
    title: "Sitio web",
    items: [
      { label: "Contenido web", path: "/contenido", icon: Globe, roles: ["ADMIN", "SUPERADMIN"] },
      { label: "Banners e imágenes", path: "/banners", icon: Images, roles: ["ADMIN", "SUPERADMIN"] },
      { label: "Preguntas frecuentes", path: "/faq", icon: FileQuestion, roles: ["ADMIN", "SUPERADMIN"] },
      { label: "Valoraciones", path: "/valoraciones", icon: Star, roles: ["ADMIN", "SUPERADMIN"] },
    ],
  },
  {
    title: "Sistema",
    items: [
      { label: "Notificaciones", path: "/notificaciones", icon: Bell, roles: ["ADMIN", "SUPERADMIN"] },
      { label: "Auditoría", path: "/auditoria", icon: ShieldCheck, roles: ["SUPERADMIN"] },
      { label: "Configuración", path: "/configuracion", icon: Settings, roles: ["SUPERADMIN"] },
      { label: "Roles y permisos", path: "/roles", icon: ShieldCheck, roles: ["SUPERADMIN"] },
    ],
  },
];



/* ─── Valores iniciales transferidos al almacenamiento persistente ── */
export const SETTINGS_SEED = DEFAULT_STORE_SETTINGS;
export const CONTENT_SEED = DEFAULT_SITE_CONTENT;
export const FAQ_SEED = DEFAULT_FAQS;
export const BANNERS_SEED = DEFAULT_BANNERS;

export interface AuditEntry {
  id: string;
  user: string;
  action: string;
  module: string;
  date: string;
}

export type SalesPeriod = "Día" | "Semana" | "Mes" | "Año";

const CATEGORY_LABELS: Record<string, string> = {
  alpacas: "Camélidos",
  camelidos: "Camélidos",
  ovejas: "Ovinos",
  ovinos: "Ovinos",
};

function normalizeCategory(value: string): string {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "");
}

function categoryLabel(slug: string): string {
  return CATEGORY_LABELS[slug] ?? slug.replace(/[-_]/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function parseOrderDate(dateISO: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(dateISO);
  if (!match) return null;
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  return Number.isNaN(date.getTime()) ? null : date;
}

function startOfPeriod(date: Date, period: SalesPeriod): Date {
  const start = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  if (period === "Semana") {
    start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
  } else if (period === "Mes") {
    start.setDate(1);
  } else if (period === "Año") {
    start.setMonth(0, 1);
  }
  return start;
}

function nextPeriod(start: Date, period: SalesPeriod): Date {
  const end = new Date(start);
  if (period === "Día") end.setDate(end.getDate() + 1);
  else if (period === "Semana") end.setDate(end.getDate() + 7);
  else if (period === "Mes") end.setMonth(end.getMonth() + 1);
  else end.setFullYear(end.getFullYear() + 1);
  return end;
}

function periodLabel(start: Date, end: Date, period: SalesPeriod): string {
  const formatDate = (date: Date, options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat("es-PE", options).format(date);
  if (period === "Día") return formatDate(start, { day: "numeric", month: "long", year: "numeric" });
  if (period === "Semana") {
    const lastDay = new Date(end);
    lastDay.setDate(lastDay.getDate() - 1);
    return `${formatDate(start, { day: "numeric", month: "short" })} – ${formatDate(lastDay, { day: "numeric", month: "short", year: "numeric" })}`;
  }
  if (period === "Mes") return formatDate(start, { month: "long", year: "numeric" });
  return String(start.getFullYear());
}

export interface AnalyticsOrder {
  dateISO: string;
  status: string;
  paymentStatus: string;
  payment: string;
  shippingMethod: string;
  shippingDepartment: string;
  shippingProvince: string;
  shippingDistrict: string;
  totalCents: number;
  discountCents?: number;
  lines: {
    productId: string;
    productName: string;
    qty: number;
    lineTotalCents: number;
    categorySlug: string;
    /** Costo unitario del proveedor; null si no está registrado. */
    supplierUnitCostCents?: number | null;
  }[];
}

export interface SalesReport {
  dateLabel: string;
  revenue: number;
  collectedRevenue: number | null;
  paidCount: number;
  cancelled: number;
  averageTicket: number;
  /** Venta menos costo del proveedor, solo de pedidos con costo completo. */
  margin: number;
  /** Margen sobre la venta de esos pedidos, en %. */
  marginRate: number | null;
  /** Pedidos pagados sin costo de proveedor registrado (fuera del margen). */
  uncostedOrders: number;
  salesByPeriod: { label: string; value: number }[];
  salesByCategory: { label: string; amount: number; value: number }[];
  paymentMethods: { label: string; value: number }[];
  productSales: { id: string; name: string; quantity: number; revenue: number }[];
  categories: { value: string; label: string }[];
  mapPoints: {
    department: string;
    province: string;
    district: string;
    revenue: number;
    pickup: boolean;
  }[];
}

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
  const revenueForLines = (lines: typeof orders[number]["lines"]) =>
    lines.reduce((total, line) => total + line.lineTotalCents / 100, 0);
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
    .map(([label, amount]) => ({ label, amount, value: revenue ? Math.round((amount / revenue) * 1000) / 10 : 0 }))
    .sort((a, b) => b.amount - a.amount);

  const paymentCounts = new Map<string, number>();
  for (const { order } of paidOrders) {
    paymentCounts.set(order.payment, (paymentCounts.get(order.payment) ?? 0) + 1);
  }
  const paymentMethods = [...paymentCounts.entries()]
    .map(([method, count]) => ({
      label: method === "yape" ? "Yape" : method === "transferencia" ? "Transferencia" : method === "efectivo" ? "Efectivo" : method === "tarjeta" ? "Tarjeta" : method,
      value: paidOrders.length ? Math.round((count / paidOrders.length) * 1000) / 10 : 0,
    }))
    .sort((a, b) => b.value - a.value);

  const productSales = [...productTotals.entries()]
    .map(([id, product]) => ({ id, ...product }))
    .sort((a, b) => b.quantity - a.quantity || b.revenue - a.revenue);

  const bucketCount = period === "Día" ? 1 : period === "Semana" ? 7 : period === "Año" ? 12 : Math.ceil(new Date(start.getFullYear(), start.getMonth() + 1, 0).getDate() / 7);
  const salesByPeriod = Array.from({ length: bucketCount }, (_, index) => {
    let bucketStart: Date;
    let label: string;
    if (period === "Año") {
      bucketStart = new Date(start.getFullYear(), index, 1);
      label = new Intl.DateTimeFormat("es-PE", { month: "short" }).format(bucketStart);
    } else if (period === "Mes") {
      bucketStart = new Date(start.getFullYear(), start.getMonth(), index * 7 + 1);
      const lastDay = Math.min(index * 7 + 7, new Date(start.getFullYear(), start.getMonth() + 1, 0).getDate());
      label = `${index * 7 + 1}–${lastDay}`;
    } else if (period === "Semana") {
      bucketStart = new Date(start.getFullYear(), start.getMonth(), start.getDate() + index);
      label = new Intl.DateTimeFormat("es-PE", { weekday: "short", day: "numeric" }).format(bucketStart);
    } else {
      bucketStart = start;
      label = new Intl.DateTimeFormat("es-PE", { day: "numeric", month: "short" }).format(bucketStart);
    }
    const bucketEnd = period === "Año"
      ? new Date(start.getFullYear(), index + 1, 1)
      : period === "Mes"
        ? new Date(start.getFullYear(), start.getMonth(), index * 7 + 8)
        : new Date(bucketStart.getFullYear(), bucketStart.getMonth(), bucketStart.getDate() + 1);
    const value = paidOrders.reduce((total, { date, lines }) => date >= bucketStart && date < bucketEnd ? total + revenueForLines(lines) : total, 0);
    return { label, value };
  });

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
      revenue: lines.reduce((total, line) => total + line.lineTotalCents / 100, 0),
      pickup: order.shippingMethod === "recojo",
    })),
  };
}
