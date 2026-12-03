ALTER TABLE "orders" ADD COLUMN "sourcing_status" text;
--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "card_attempt_status" text;
--> statement-breakpoint
ALTER TABLE "orders" ADD CONSTRAINT "orders_sourcing_status_check" CHECK ("sourcing_status" IS NULL OR "sourcing_status" IN ('pendiente', 'confirmado'));
--> statement-breakpoint
ALTER TABLE "orders" ADD CONSTRAINT "orders_card_attempt_status_check" CHECK ("card_attempt_status" IS NULL OR "card_attempt_status" IN ('procesando', 'revision'));
--> statement-breakpoint
ALTER TABLE "order_items" ADD COLUMN "supplier_id" text REFERENCES "suppliers"("id") ON DELETE RESTRICT;
--> statement-breakpoint
ALTER TABLE "order_items" ADD COLUMN "supplier_name" text;
--> statement-breakpoint
ALTER TABLE "order_items" ADD COLUMN "supplier_unit_cost_cents" integer;
--> statement-breakpoint
ALTER TABLE "order_items" ADD COLUMN "supplier_purchased_at" timestamp;
--> statement-breakpoint
ALTER TABLE "order_items" ADD CONSTRAINT "order_items_supplier_cost_check" CHECK ("supplier_unit_cost_cents" IS NULL OR "supplier_unit_cost_cents" > 0);
