CREATE TYPE "public"."order_payment_status" AS ENUM('pendiente', 'confirmado', 'rechazado', 'reembolso');--> statement-breakpoint
CREATE TYPE "public"."order_shipment_status" AS ENUM('pendiente', 'preparando', 'en-ruta', 'entregado', 'incidencia');--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "payment_status" "order_payment_status" DEFAULT 'pendiente' NOT NULL;--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "payment_reference" text;--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "payment_reject_reason" text;--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "paid_at" timestamp;--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "shipment_carrier" text;--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "shipment_tracking" text;--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "shipment_status" "order_shipment_status" DEFAULT 'pendiente' NOT NULL;