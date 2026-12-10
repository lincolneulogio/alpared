-- Límite de peticiones compartido entre instancias de Vercel (la memoria de cada
-- instancia no sirve: cada una llevaría su propia cuenta).
CREATE TABLE IF NOT EXISTS "rate_limit_buckets" (
  "key" text PRIMARY KEY NOT NULL,
  "count" integer NOT NULL,
  "reset_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "rate_limit_buckets_reset_at_idx" ON "rate_limit_buckets" ("reset_at");
--> statement-breakpoint
-- Las líneas se leen por pedido en cada pago a productor, reembolso y listado.
CREATE INDEX IF NOT EXISTS "order_items_order_id_idx" ON "order_items" ("order_id");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "user_notifications_user_id_idx" ON "user_notifications" ("user_id", "created_at");
