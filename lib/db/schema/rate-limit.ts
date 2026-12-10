import { integer, pgTable, text, timestamp } from "drizzle-orm/pg-core";

/**
 * Contadores de límite de peticiones compartidos entre instancias.
 * `key` es un hash (nunca la IP ni el correo en claro).
 */
export const rateLimitBuckets = pgTable("rate_limit_buckets", {
  key: text("key").primaryKey(),
  count: integer("count").notNull(),
  resetAt: timestamp("reset_at", { withTimezone: true }).notNull(),
});
