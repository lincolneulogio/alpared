import {
  boolean,
  check,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

import { user } from "./auth";

export const productAvailability = pgEnum("product_availability", [
  "disponible",
  "bajo-pedido",
]);

export const productType = pgEnum("product_type", [
  "animal-vivo",
  "lana-vellon",
  "fibra-procesada",
  "otros",
]);

export const categories = pgTable("categories", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  description: text("description"),
  imageSrc: text("image_src").notNull().default("/images/auth-hero.jpg"),
  sortOrder: integer("sort_order").notNull().default(0),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at")
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
});

export const products = pgTable("products", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  description: text("description").notNull(),
  categoryId: text("category_id")
    .notNull()
    .references(() => categories.id, { onDelete: "restrict" }),
  supplierId: text("supplier_id"),
  priceCents: integer("price_cents").notNull(),
  costPriceCents: integer("cost_price_cents"),
  unit: text("unit"),
  availability: productAvailability("availability")
    .notNull()
    .default("bajo-pedido"),
  type: productType("type").notNull(),
  imageSrc: text("image_src").notNull(),
  imageGallery: text("image_gallery").array().notNull().default([]),
  highlights: text("highlights").array().notNull().default([]),
  specifications: jsonb("specifications").$type<{ label: string; value: string }[]>().notNull().default([]),
  stock: integer("stock").notNull().default(0),
  minOrderQuantity: integer("min_order_quantity").notNull().default(1),
  sortOrder: integer("sort_order").notNull().default(0),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at")
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
});

export const productVariants = pgTable("product_variants", {
  id: text("id").primaryKey(),
  productId: text("product_id")
    .notNull()
    .references(() => products.id, { onDelete: "cascade" }),
  sku: text("sku").notNull().unique(),
  name: text("name").notNull(),
  priceCents: integer("price_cents"),
  stock: integer("stock").notNull().default(0),
  imageUrl: text("image_url"),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const productCertificates = pgTable("product_certificates", {
  id: text("id").primaryKey(),
  productId: text("product_id")
    .notNull()
    .references(() => products.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  type: text("type").notNull(),
  url: text("url").notNull(),
  /** Clave (customId) del archivo en UploadThing, para borrarlo junto con el certificado. */
  fileKey: text("file_key").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, (table) => [
  index("product_certificates_product_id_idx").on(table.productId),
]);

/** Clientes que piden un aviso cuando un artículo agotado vuelva a estar disponible. */
export const stockAlerts = pgTable("stock_alerts", {
  id: text("id").primaryKey(),
  productId: text("product_id").notNull().references(() => products.id, { onDelete: "cascade" }),
  email: text("email").notNull(),
  userId: text("user_id").references(() => user.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  notifiedAt: timestamp("notified_at"),
}, (table) => [
  uniqueIndex("stock_alerts_pending_unique").on(table.productId, sql`lower(${table.email})`).where(sql`${table.notifiedAt} is null`),
  index("stock_alerts_pending_idx").on(table.productId).where(sql`${table.notifiedAt} is null`),
]);

export const productReviews = pgTable("product_reviews", {
  id: text("id").primaryKey(),
  productId: text("product_id").notNull().references(() => products.id, { onDelete: "cascade" }),
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  rating: integer("rating").notNull(),
  comment: text("comment").notNull(),
  isVisible: boolean("is_visible").notNull().default(true),
  adminReply: text("admin_reply"),
  adminRepliedAt: timestamp("admin_replied_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, (table) => [
  uniqueIndex("product_reviews_user_product_unique").on(table.userId, table.productId),
  check("product_reviews_rating_range", sql`${table.rating} >= 1 AND ${table.rating} <= 5`),
]);
