-- Cantidad mínima que un cliente debe pedir de cada producto (1 = sin mínimo).
ALTER TABLE "products" ADD COLUMN "min_order_quantity" integer DEFAULT 1 NOT NULL;
--> statement-breakpoint
ALTER TABLE "products" ADD CONSTRAINT "products_min_order_quantity_check" CHECK ("min_order_quantity" BETWEEN 1 AND 10000);
