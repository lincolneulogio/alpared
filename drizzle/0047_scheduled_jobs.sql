-- Plazo del adelanto (recordatorios y vencimiento) y avisos de reposición.
ALTER TABLE "orders" ADD COLUMN IF NOT EXISTS "sourcing_confirmed_at" timestamp;
--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN IF NOT EXISTS "deposit_reminders_sent" integer DEFAULT 0 NOT NULL;
--> statement-breakpoint
-- Los pedidos ya confirmados toman su fecha de creación como inicio del plazo.
UPDATE "orders" SET "sourcing_confirmed_at" = "created_at" WHERE "sourcing_status" = 'confirmado' AND "sourcing_confirmed_at" IS NULL;
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "stock_alerts" (
  "id" text PRIMARY KEY NOT NULL,
  "product_id" text NOT NULL REFERENCES "products"("id") ON DELETE cascade,
  "email" text NOT NULL,
  "user_id" text REFERENCES "user"("id") ON DELETE set null,
  "created_at" timestamp DEFAULT now() NOT NULL,
  "notified_at" timestamp
);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "stock_alerts_pending_unique" ON "stock_alerts" USING btree ("product_id", lower("email")) WHERE "notified_at" is null;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "stock_alerts_pending_idx" ON "stock_alerts" USING btree ("product_id") WHERE "notified_at" is null;
