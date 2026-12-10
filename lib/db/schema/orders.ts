import { sql } from "drizzle-orm";
import {
  bigint,
  boolean,
  index,
  integer,
  pgEnum,
  pgTable,
  text,
  timestamp,
} from "drizzle-orm/pg-core";

import { user } from "./auth";
import { productAvailability, productType } from "./catalog";
import { suppliers } from "./suppliers";

export const orderStatus = pgEnum("order_status", [
  "pendiente",
  "confirmado",
  "preparando",
  "en-camino",
  "entregado",
  "cancelado",
]);

export const orderShippingMethod = pgEnum("order_shipping_method", ["nacional", "recojo"]);
export const orderPaymentMethod = pgEnum("order_payment_method", ["yape", "transferencia", "efectivo", "tarjeta"]);
export const orderPaymentStatus = pgEnum("order_payment_status", ["pendiente", "confirmado", "rechazado", "reembolso"]);
export const orderShipmentStatus = pgEnum("order_shipment_status", ["pendiente", "preparando", "en-ruta", "entregado", "incidencia"]);

export const orders = pgTable("orders", {
  id: text("id").primaryKey(),
  userId: text("user_id").references(() => user.id, { onDelete: "set null" }),
  number: text("number").notNull().unique(),
  status: orderStatus("status").notNull().default("pendiente"),
  buyerName: text("buyer_name").notNull(),
  buyerEmail: text("buyer_email").notNull(),
  buyerPhone: text("buyer_phone").notNull(),
  buyerDni: text("buyer_dni").notNull().default(""),
  documentKind: text("document_kind").notNull().default("boleta"),
  buyerRuc: text("buyer_ruc").notNull().default(""),
  buyerBusinessName: text("buyer_business_name").notNull().default(""),
  shippingDepartment: text("shipping_department").notNull(),
  shippingProvince: text("shipping_province").notNull(),
  shippingDistrict: text("shipping_district").notNull(),
  shippingAddress: text("shipping_address").notNull(),
  shippingMethod: orderShippingMethod("shipping_method").notNull(),
  paymentMethod: orderPaymentMethod("payment_method").notNull(),
  paymentStatus: orderPaymentStatus("payment_status").notNull().default("pendiente"),
  paymentReference: text("payment_reference"),
  /** Captura privada del pago (Yape o transferencia) subida por el cliente; clave en UploadThing. */
  paymentReceiptKey: text("payment_receipt_key"),
  paymentRejectReason: text("payment_reject_reason"),
  paidAt: timestamp("paid_at"),
  /** Adelanto (50 %) que el cliente paga al confirmarse el pedido; null en pedidos antiguos pagados al 100 %. */
  depositCents: bigint("deposit_cents", { mode: "number" }),
  /** Saldo contra entrega. */
  balanceStatus: text("balance_status").$type<"pendiente" | "confirmado">().notNull().default("pendiente"),
  balanceReference: text("balance_reference"),
  balancePaidAt: timestamp("balance_paid_at"),
  /** Flete y SENASA reales pagados por AlpaRed; null mientras no se registren. */
  logisticsCostCents: bigint("logistics_cost_cents", { mode: "number" }),
  shipmentCarrier: text("shipment_carrier"),
  shipmentTracking: text("shipment_tracking"),
  shipmentStatus: orderShipmentStatus("shipment_status").notNull().default("pendiente"),
  subtotalCents: bigint("subtotal_cents", { mode: "number" }).notNull(),
  discountCents: bigint("discount_cents", { mode: "number" }).notNull().default(0),
  shippingCents: bigint("shipping_cents", { mode: "number" }).notNull(),
  taxBaseCents: bigint("tax_base_cents", { mode: "number" }).notNull().default(0),
  igvCents: bigint("igv_cents", { mode: "number" }).notNull().default(0),
  totalCents: bigint("total_cents", { mode: "number" }).notNull(),
  culqiChargeId: text("culqi_charge_id"),
  acceptedTerms: boolean("accepted_terms").notNull().default(false),
  sourcingStatus: text("sourcing_status").$type<"pendiente" | "confirmado">().notNull().default("pendiente"),
  /** Cuándo se confirmó la disponibilidad: desde ahí corre el plazo para pagar el adelanto. */
  sourcingConfirmedAt: timestamp("sourcing_confirmed_at"),
  /** Recordatorios de adelanto ya enviados (la tarea programada los envía una sola vez cada uno). */
  depositRemindersSent: integer("deposit_reminders_sent").notNull().default(0),
  cardAttemptStatus: text("card_attempt_status").$type<"procesando" | "revision">(),
  checkoutIpHash: text("checkout_ip_hash"),
  internalNotes: text("internal_notes").notNull().default(""),
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, (table) => [
  index("orders_created_at_idx").on(table.createdAt),
  index("orders_checkout_ip_created_idx").on(table.checkoutIpHash, table.createdAt),
  index("orders_buyer_email_lower_idx").on(sql`lower(${table.buyerEmail})`),
]);

export const orderItems = pgTable("order_items", {
  id: text("id").primaryKey(),
  orderId: text("order_id")
    .notNull()
    .references(() => orders.id, { onDelete: "cascade" }),
  productId: text("product_id").notNull(),
  productName: text("product_name").notNull(),
  productSlug: text("product_slug").notNull(),
  productDescription: text("product_description").notNull(),
  categorySlug: text("category_slug").notNull(),
  categoryName: text("category_name").notNull(),
  imageSrc: text("image_src").notNull(),
  unit: text("unit"),
  availability: productAvailability("availability").notNull(),
  type: productType("type").notNull(),
  variantId: text("variant_id"),
  variantName: text("variant_name").notNull().default(""),
  sku: text("sku").notNull().default(""),
  quantity: integer("quantity").notNull(),
  unitPriceCents: integer("unit_price_cents").notNull(),
  lineTotalCents: bigint("line_total_cents", { mode: "number" }).notNull(),
  supplierId: text("supplier_id").references(() => suppliers.id, { onDelete: "restrict" }),
  supplierName: text("supplier_name"),
  supplierUnitCostCents: integer("supplier_unit_cost_cents"),
  /** Anticipo (50 %) pagado al productor. */
  supplierPurchasedAt: timestamp("supplier_purchased_at"),
  /** Datos preparados para pagar el anticipo; supplierPurchasedAt confirma el pago real. */
  supplierAdvancePreparedAt: timestamp("supplier_advance_prepared_at"),
  supplierAdvanceMethod: text("supplier_advance_method").$type<"efectivo" | "yape" | "transferencia">(),
  supplierAdvanceDestination: text("supplier_advance_destination"),
  supplierAdvanceReference: text("supplier_advance_reference"),
  supplierAdvanceReceiptKey: text("supplier_advance_receipt_key"),
  /** Saldo (50 %) pagado al productor tras cobrar el saldo al cliente. */
  supplierBalancePaidAt: timestamp("supplier_balance_paid_at"),
  /** Datos preparados para pagar el saldo; supplierBalancePaidAt confirma el pago real. */
  supplierBalancePreparedAt: timestamp("supplier_balance_prepared_at"),
  supplierBalanceMethod: text("supplier_balance_method").$type<"efectivo" | "yape" | "transferencia">(),
  supplierBalanceDestination: text("supplier_balance_destination"),
  supplierBalanceReference: text("supplier_balance_reference"),
  supplierBalanceReceiptKey: text("supplier_balance_receipt_key"),
}, (table) => [index("order_items_order_id_idx").on(table.orderId)]);
