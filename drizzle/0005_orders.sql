CREATE TYPE "public"."order_status" AS ENUM ('confirmado', 'preparando', 'en-camino', 'entregado', 'cancelado');
--> statement-breakpoint
CREATE TYPE "public"."order_shipping_method" AS ENUM ('nacional', 'recojo');
--> statement-breakpoint
CREATE TYPE "public"."order_payment_method" AS ENUM ('yape', 'transferencia', 'efectivo');
--> statement-breakpoint
CREATE TABLE "orders" (
  "id" text PRIMARY KEY NOT NULL,
  "number" text NOT NULL,
  "status" "public"."order_status" DEFAULT 'confirmado' NOT NULL,
  "buyer_name" text NOT NULL,
  "buyer_email" text NOT NULL,
  "buyer_phone" text NOT NULL,
  "buyer_dni" text DEFAULT '' NOT NULL,
  "shipping_department" text NOT NULL,
  "shipping_province" text NOT NULL,
  "shipping_district" text NOT NULL,
  "shipping_address" text NOT NULL,
  "shipping_method" "public"."order_shipping_method" NOT NULL,
  "payment_method" "public"."order_payment_method" NOT NULL,
  "subtotal_cents" bigint NOT NULL,
  "shipping_cents" bigint NOT NULL,
  "total_cents" bigint NOT NULL,
  "created_at" timestamp DEFAULT now() NOT NULL,
  CONSTRAINT "orders_number_unique" UNIQUE("number")
);
--> statement-breakpoint
CREATE TABLE "order_items" (
  "id" text PRIMARY KEY NOT NULL,
  "order_id" text NOT NULL,
  "product_id" text NOT NULL,
  "product_name" text NOT NULL,
  "product_slug" text NOT NULL,
  "product_description" text NOT NULL,
  "category_slug" text NOT NULL,
  "category_name" text NOT NULL,
  "image_src" text NOT NULL,
  "unit" text,
  "availability" "public"."product_availability" NOT NULL,
  "type" "public"."product_type" NOT NULL,
  "quantity" integer NOT NULL,
  "unit_price_cents" integer NOT NULL,
  "line_total_cents" bigint NOT NULL,
  CONSTRAINT "order_items_order_id_orders_id_fk" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id") ON DELETE cascade
);

