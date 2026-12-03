-- Add costPriceCents to products table
ALTER TABLE "products" ADD COLUMN IF NOT EXISTS "cost_price_cents" integer;

-- Drop old supplierOffers table if exists
DROP TABLE IF EXISTS "supplier_offers" CASCADE;

-- Create new supplierProducts table
CREATE TABLE IF NOT EXISTS "supplier_products" (
  "id" text PRIMARY KEY,
  "supplier_id" text NOT NULL REFERENCES "suppliers"("id") ON DELETE CASCADE,
  "type" text NOT NULL,
  "name" text NOT NULL,
  "cost_cents" integer NOT NULL,
  "available_quantity" integer,
  "notes" text NOT NULL DEFAULT '',
  "is_active" boolean NOT NULL DEFAULT true,
  "created_at" timestamp DEFAULT now() NOT NULL,
  "updated_at" timestamp DEFAULT now() NOT NULL,
  CONSTRAINT "supplier_products_cost_positive" CHECK ("cost_cents" > 0),
  CONSTRAINT "supplier_products_quantity_nonnegative" CHECK ("available_quantity" IS NULL OR "available_quantity" >= 0)
);

-- Create index for faster queries
CREATE INDEX IF NOT EXISTS "supplier_products_supplier_id_idx" ON "supplier_products"("supplier_id");
