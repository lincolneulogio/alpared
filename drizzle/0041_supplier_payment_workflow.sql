ALTER TABLE "order_items" ADD COLUMN "supplier_advance_prepared_at" timestamp;
--> statement-breakpoint
ALTER TABLE "order_items" ADD COLUMN "supplier_advance_method" text;
--> statement-breakpoint
ALTER TABLE "order_items" ADD COLUMN "supplier_advance_destination" text;
--> statement-breakpoint
ALTER TABLE "order_items" ADD COLUMN "supplier_advance_reference" text;
--> statement-breakpoint
ALTER TABLE "order_items" ADD COLUMN "supplier_advance_receipt_key" text;
--> statement-breakpoint
ALTER TABLE "order_items" ADD COLUMN "supplier_balance_prepared_at" timestamp;
--> statement-breakpoint
ALTER TABLE "order_items" ADD COLUMN "supplier_balance_method" text;
--> statement-breakpoint
ALTER TABLE "order_items" ADD COLUMN "supplier_balance_destination" text;
--> statement-breakpoint
ALTER TABLE "order_items" ADD COLUMN "supplier_balance_reference" text;
--> statement-breakpoint
ALTER TABLE "order_items" ADD COLUMN "supplier_balance_receipt_key" text;
