import { boolean, index, jsonb, pgTable, text, timestamp, uniqueIndex } from "drizzle-orm/pg-core";
import { user } from "./auth";

export const userAddresses = pgTable("user_addresses", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  label: text("label").notNull().default("Casa"),
  address: text("address").notNull(),
  district: text("district").notNull(),
  province: text("province").notNull(),
  department: text("department").notNull(),
  principal: boolean("principal").notNull().default(false),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at")
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
});

export const userNotifications = pgTable("user_notifications", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  orderId: text("order_id"),
  href: text("href"),
  title: text("title").notNull(),
  text: text("text").notNull(),
  type: text("type").notNull().default("info"),
  unread: boolean("unread").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, (table) => [index("user_notifications_user_id_idx").on(table.userId, table.createdAt)]);

export const adminNotificationReads = pgTable("admin_notification_reads", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  notificationId: text("notification_id").notNull(),
  readAt: timestamp("read_at").notNull().defaultNow(),
}, (table) => [uniqueIndex("admin_notification_reads_user_notification_unique").on(table.userId, table.notificationId)]);

export const userPrefs = pgTable("user_prefs", {
  userId: text("user_id")
    .primaryKey()
    .references(() => user.id, { onDelete: "cascade" }),
  prefs: jsonb("prefs")
    .notNull()
    .default({ estado: true, promos: false, nuevos: false, fundo: false }),
  updatedAt: timestamp("updated_at")
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
});

export const userFavorites = pgTable("user_favorites", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  productId: text("product_id").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, (table) => [uniqueIndex("user_favorites_user_product_unique").on(table.userId, table.productId)]);

export const accountSchema = {
  userAddresses,
  userNotifications,
  adminNotificationReads,
  userPrefs,
  userFavorites,
};
