import { integer, pgEnum, pgTable, text, timestamp } from "drizzle-orm/pg-core";

import { orders } from "./orders";

export const inventoryMovementType = pgEnum("inventory_movement_type", [
  "entrada",
  "salida",
  "ajuste",
]);

export const inventorySettings = pgTable("inventory_settings", {
  id: text("id").primaryKey(),
  minStock: integer("min_stock").notNull().default(7),
  updatedAt: timestamp("updated_at").notNull().defaultNow().$onUpdate(() => new Date()),
});

export const inventoryMovements = pgTable("inventory_movements", {
  id: text("id").primaryKey(),
  productId: text("product_id").notNull(),
  variantId: text("variant_id"),
  productName: text("product_name").notNull(),
  orderId: text("order_id").references(() => orders.id, { onDelete: "set null" }),
  type: inventoryMovementType("type").notNull(),
  quantity: integer("quantity").notNull(),
  reason: text("reason").notNull(),
  createdBy: text("created_by").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});
