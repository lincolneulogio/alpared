import { boolean, integer, jsonb, pgTable, text, timestamp } from "drizzle-orm/pg-core";

import type { SiteContent, StoreSettings } from "@/lib/site/types";

export const siteConfig = pgTable("site_config", {
  id: text("id").primaryKey(),
  settings: jsonb("settings").$type<StoreSettings>().notNull(),
  content: jsonb("content").$type<SiteContent>().notNull(),
  updatedAt: timestamp("updated_at").notNull().defaultNow().$onUpdate(() => new Date()),
});

export const siteFaqs = pgTable("site_faqs", {
  id: text("id").primaryKey(),
  question: text("question").notNull(),
  answer: text("answer").notNull(),
  active: boolean("active").notNull().default(true),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const siteBanners = pgTable("site_banners", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  location: text("location").notNull(),
  image: text("image").notNull(),
  sortOrder: integer("sort_order").notNull().default(0),
  active: boolean("active").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});
