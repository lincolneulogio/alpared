ALTER TYPE "public"."order_payment_method" ADD VALUE IF NOT EXISTS 'tarjeta';
--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN IF NOT EXISTS "document_kind" text DEFAULT 'boleta' NOT NULL;
--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN IF NOT EXISTS "buyer_ruc" text DEFAULT '' NOT NULL;
--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN IF NOT EXISTS "buyer_business_name" text DEFAULT '' NOT NULL;
--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN IF NOT EXISTS "discount_cents" bigint DEFAULT 0 NOT NULL;
--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN IF NOT EXISTS "tax_base_cents" bigint DEFAULT 0 NOT NULL;
--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN IF NOT EXISTS "igv_cents" bigint DEFAULT 0 NOT NULL;
--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN IF NOT EXISTS "coupon_code" text;
--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN IF NOT EXISTS "culqi_charge_id" text;
--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN IF NOT EXISTS "fiscal_series" text;
--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN IF NOT EXISTS "fiscal_number" integer;
--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN IF NOT EXISTS "accepted_terms" boolean DEFAULT false NOT NULL;
--> statement-breakpoint
ALTER TABLE "order_items" ADD COLUMN IF NOT EXISTS "variant_id" text;
--> statement-breakpoint
ALTER TABLE "order_items" ADD COLUMN IF NOT EXISTS "variant_name" text DEFAULT '' NOT NULL;
--> statement-breakpoint
ALTER TABLE "order_items" ADD COLUMN IF NOT EXISTS "sku" text DEFAULT '' NOT NULL;
--> statement-breakpoint
ALTER TABLE "inventory_movements" ADD COLUMN IF NOT EXISTS "variant_id" text;
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "product_variants" (
  "id" text PRIMARY KEY,
  "product_id" text NOT NULL REFERENCES "products"("id") ON DELETE CASCADE,
  "sku" text NOT NULL UNIQUE,
  "name" text NOT NULL,
  "price_cents" integer,
  "stock" integer DEFAULT 0 NOT NULL,
  "is_active" boolean DEFAULT true NOT NULL,
  "created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "product_variants_product_idx" ON "product_variants" ("product_id");
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "coupons" (
  "id" text PRIMARY KEY,
  "code" text NOT NULL UNIQUE,
  "kind" text NOT NULL,
  "value" integer NOT NULL,
  "min_subtotal_cents" integer DEFAULT 0 NOT NULL,
  "max_uses" integer,
  "used_count" integer DEFAULT 0 NOT NULL,
  "active" boolean DEFAULT true NOT NULL,
  "expires_at" timestamp,
  "created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "carts" (
  "id" text PRIMARY KEY,
  "user_id" text NOT NULL UNIQUE REFERENCES "user"("id") ON DELETE CASCADE,
  "updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "cart_items" (
  "id" text PRIMARY KEY,
  "cart_id" text NOT NULL REFERENCES "carts"("id") ON DELETE CASCADE,
  "product_id" text NOT NULL,
  "variant_id" text DEFAULT '' NOT NULL,
  "qty" integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "cart_items_line_unique" ON "cart_items" ("cart_id", "product_id", "variant_id");
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "fiscal_series" (
  "series" text PRIMARY KEY,
  "next_number" integer DEFAULT 1 NOT NULL
);
--> statement-breakpoint
INSERT INTO "fiscal_series" ("series", "next_number") VALUES ('B001', 1), ('F001', 1) ON CONFLICT ("series") DO NOTHING;
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "newsletter_deliveries" (
  "id" text PRIMARY KEY,
  "campaign_id" text NOT NULL REFERENCES "newsletter_campaigns"("id") ON DELETE CASCADE,
  "subscription_id" text NOT NULL,
  "email" text NOT NULL,
  "status" text DEFAULT 'pending' NOT NULL,
  "created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "newsletter_deliveries_unique" ON "newsletter_deliveries" ("campaign_id", "subscription_id");
