-- Modalidad de pago del plan de negocios: 50 % de adelanto y 50 % contra entrega,
-- con el pago al productor también en dos partes. Los pedidos existentes quedan
-- con deposit_cents NULL (pagados al 100 %), por lo que no cambia su flujo.
ALTER TABLE "orders" ADD COLUMN "deposit_cents" bigint;
--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "balance_status" text DEFAULT 'pendiente' NOT NULL;
--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "balance_reference" text;
--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "balance_paid_at" timestamp;
--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "logistics_cost_cents" bigint;
--> statement-breakpoint
ALTER TABLE "orders" ADD CONSTRAINT "orders_balance_status_check" CHECK ("balance_status" IN ('pendiente', 'confirmado'));
--> statement-breakpoint
ALTER TABLE "orders" ADD CONSTRAINT "orders_deposit_range_check" CHECK ("deposit_cents" IS NULL OR ("deposit_cents" > 0 AND "deposit_cents" <= "total_cents"));
--> statement-breakpoint
ALTER TABLE "orders" ADD CONSTRAINT "orders_logistics_cost_nonnegative" CHECK ("logistics_cost_cents" IS NULL OR "logistics_cost_cents" >= 0);
--> statement-breakpoint
ALTER TABLE "order_items" ADD COLUMN "supplier_balance_paid_at" timestamp;
--> statement-breakpoint
-- Los pedidos antiguos ya cerraron con el proveedor en un solo pago.
UPDATE "order_items" SET "supplier_balance_paid_at" = "supplier_purchased_at"
WHERE "supplier_purchased_at" IS NOT NULL;
--> statement-breakpoint
-- AlpaRed no mantiene inventario propio: todo se vende bajo pedido.
UPDATE "products" SET "availability" = 'bajo-pedido' WHERE "availability" = 'disponible';
