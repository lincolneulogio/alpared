/** Tipos de la cuenta del cliente y de los pedidos que devuelve la API. */

export type OrderStatus = "pendiente" | "confirmado" | "preparando" | "en-camino" | "entregado" | "cancelado";
export type PaymentStatus = "pendiente" | "confirmado" | "rechazado" | "reembolso";
export type ShipmentStatus = "pendiente" | "preparando" | "en-ruta" | "entregado" | "incidencia";

export interface AccountPaymentUpdate {
  status?: PaymentStatus;
  reference?: string;
  rejectReason?: string;
  /** Obligatorio al reembolsar. */
  refundReason?: string;
  /** Reembolso con pagos a productores ya hechos: el equipo asume ese importe. */
  acknowledgeSupplierPayments?: boolean;
}

export interface AccountShipmentUpdate {
  carrier: string;
  tracking: string;
  status: ShipmentStatus;
}

export interface AccountProfile {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  phoneNumber: string | null;
  image: string | null;
}

export interface AccountAddress {
  id: string;
  label: string;
  address: string;
  district: string;
  province: string;
  department: string;
  principal: boolean;
  createdAt: string;
}

export type AccountNotificationType = "pedidos" | "promociones" | "novedades" | "fundo" | "sistema";

export interface AccountNotification {
  id: string;
  title: string;
  text: string;
  type: AccountNotificationType;
  unread: boolean;
  orderId?: string | null;
  href?: string | null;
  createdAt: string;
}

export interface AccountOrder {
  id: string;
  number: string;
  status: OrderStatus;
  dateISO: string;
  dateLabel: string;
  subtotal: number;
  discount?: number;
  taxBase?: number;
  igv?: number;
  shipping: number;
  total: number;
  documentKind?: string;
  buyerDni?: string;
  buyerRuc?: string;
  buyerBusinessName?: string;
  shippingMethod: string;
  payment: string;
  paymentStatus: PaymentStatus;
  sourcingStatus?: "pendiente" | "confirmado";
  cardAttemptStatus?: "procesando" | "revision" | null;
  paymentReference: string | null;
  /** El cliente adjuntó la captura del pago (Yape o transferencia). */
  hasPaymentReceipt?: boolean;
  /** Hasta cuándo se mantiene la reserva sin adelanto (ISO); null si no aplica. */
  depositDeadline?: string | null;
  paymentRejectReason: string | null;
  paidAt: string | null;
  /** Adelanto del 50 %; null en pedidos antiguos pagados al 100 %. */
  deposit?: number | null;
  balanceStatus?: "pendiente" | "confirmado";
  balanceReference?: string | null;
  balancePaidAt?: string | null;
  /** Solo para el equipo: flete y SENASA reales del pedido. */
  logisticsCost?: number | null;
  internalNotes?: string;
  shipmentCarrier: string | null;
  shipmentTracking: string | null;
  shipmentStatus: ShipmentStatus;
  buyerName: string;
  buyerPhone: string;
  address: string;
  shippingDepartment: string;
  shippingProvince: string;
  shippingDistrict: string;
  lines: {
    productId: string;
    productName: string;
    qty: number;
    unitPriceCents: number;
    lineTotalCents: number;
    imageSrc: string;
    categorySlug: string;
    /** Solo para el equipo: costo unitario acordado con el proveedor. */
    supplierUnitCostCents?: number | null;
    supplierPurchasedAt?: string | null;
    supplierBalancePaidAt?: string | null;
  }[];
}
