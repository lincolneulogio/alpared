import { integer, pgTable, text, timestamp, uniqueIndex } from "drizzle-orm/pg-core";

import { user } from "./auth";
import { newsletterCampaigns } from "./leads";

export const carts = pgTable("carts", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .unique()
    .references(() => user.id, { onDelete: "cascade" }),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const cartItems = pgTable("cart_items", {
  id: text("id").primaryKey(),
  cartId: text("cart_id")
    .notNull()
    .references(() => carts.id, { onDelete: "cascade" }),
  productId: text("product_id").notNull(),
  variantId: text("variant_id").notNull().default(""),
  qty: integer("qty").notNull(),
}, (table) => [
  uniqueIndex("cart_items_line_unique").on(table.cartId, table.productId, table.variantId),
]);

export const newsletterDeliveries = pgTable("newsletter_deliveries", {
  id: text("id").primaryKey(),
  campaignId: text("campaign_id")
    .notNull()
    .references(() => newsletterCampaigns.id, { onDelete: "cascade" }),
  subscriptionId: text("subscription_id").notNull(),
  email: text("email").notNull(),
  status: text("status").notNull().default("pending"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, (table) => [
  uniqueIndex("newsletter_deliveries_unique").on(table.campaignId, table.subscriptionId),
]);
