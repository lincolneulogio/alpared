ALTER TABLE "products" ADD COLUMN "stock" integer DEFAULT 0 NOT NULL;
--> statement-breakpoint
CREATE TYPE "public"."inventory_movement_type" AS ENUM ('entrada', 'salida', 'ajuste');
--> statement-breakpoint
CREATE TABLE "inventory_movements" (
  "id" text PRIMARY KEY NOT NULL,
  "product_id" text NOT NULL,
  "product_name" text NOT NULL,
  "order_id" text,
  "type" "public"."inventory_movement_type" NOT NULL,
  "quantity" integer NOT NULL,
  "reason" text NOT NULL,
  "created_by" text NOT NULL,
  "created_at" timestamp DEFAULT now() NOT NULL,
  CONSTRAINT "inventory_movements_order_id_orders_id_fk" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id") ON DELETE set null
);
