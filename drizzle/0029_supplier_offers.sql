CREATE TABLE "supplier_offers" (
  "id" text PRIMARY KEY NOT NULL,
  "supplier_id" text NOT NULL REFERENCES "suppliers"("id") ON DELETE RESTRICT,
  "product_id" text NOT NULL REFERENCES "products"("id") ON DELETE RESTRICT,
  "unit_cost_cents" integer NOT NULL,
  "available_quantity" integer,
  "availability_checked_at" timestamp,
  "notes" text DEFAULT '' NOT NULL,
  "is_active" boolean DEFAULT true NOT NULL,
  "created_at" timestamp DEFAULT now() NOT NULL,
  "updated_at" timestamp DEFAULT now() NOT NULL,
  CONSTRAINT "supplier_offers_cost_positive" CHECK ("unit_cost_cents" > 0),
  CONSTRAINT "supplier_offers_quantity_nonnegative" CHECK ("available_quantity" IS NULL OR "available_quantity" >= 0)
);
--> statement-breakpoint
CREATE UNIQUE INDEX "supplier_offers_supplier_product_unique" ON "supplier_offers" ("supplier_id", "product_id");
