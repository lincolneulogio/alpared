-- Add supplierId to products table
ALTER TABLE "products" ADD COLUMN IF NOT EXISTS "supplier_id" text;

-- Add foreign key constraint to suppliers
ALTER TABLE "products" ADD CONSTRAINT "products_supplier_id_fk" FOREIGN KEY ("supplier_id") REFERENCES "suppliers" ("id") ON DELETE RESTRICT;

-- Create index for faster queries
CREATE INDEX IF NOT EXISTS "products_supplier_id_idx" ON "products"("supplier_id");
