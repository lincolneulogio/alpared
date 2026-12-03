export type SalesPeriod = "Día" | "Semana" | "Mes" | "Año";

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
