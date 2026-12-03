ALTER TABLE "orders" ADD COLUMN "inventory_committed" boolean DEFAULT true NOT NULL;
--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "checkout_ip_hash" text;
--> statement-breakpoint
CREATE INDEX "orders_created_at_idx" ON "orders" ("created_at");
--> statement-breakpoint
CREATE INDEX "orders_checkout_ip_created_idx" ON "orders" ("checkout_ip_hash", "created_at");
--> statement-breakpoint
CREATE INDEX "orders_buyer_email_lower_idx" ON "orders" (lower("buyer_email"));
--> statement-breakpoint
UPDATE "products" AS p
SET "stock" = p."stock" + released.qty
FROM (
  SELECT oi."product_id", SUM(oi."quantity")::integer AS qty
  FROM "order_items" oi
  INNER JOIN "orders" o ON o."id" = oi."order_id"
  WHERE o."status" = 'cancelado'
     OR o."payment_status" IN ('rechazado', 'reembolso')
     OR (o."payment_status" = 'pendiente' AND o."status" = 'confirmado')
  GROUP BY oi."product_id"
) AS released
WHERE p."id" = released."product_id";
--> statement-breakpoint
INSERT INTO "inventory_movements" (
  "id",
  "product_id",
  "product_name",
  "order_id",
  "type",
  "quantity",
  "reason",
  "created_by",
  "created_at"
)
SELECT
  md5(oi."id" || ':release-unpaid'),
  oi."product_id",
  oi."product_name",
  oi."order_id",
  'entrada',
  oi."quantity",
  'Devolución automática: el pedido no conservaba un pago confirmado',
  'Migración de inventario',
  now()
FROM "order_items" oi
INNER JOIN "orders" o ON o."id" = oi."order_id"
WHERE o."status" = 'cancelado'
   OR o."payment_status" IN ('rechazado', 'reembolso')
   OR (o."payment_status" = 'pendiente' AND o."status" = 'confirmado');
--> statement-breakpoint
UPDATE "orders"
SET "inventory_committed" = false
WHERE "status" = 'cancelado'
   OR "payment_status" IN ('rechazado', 'reembolso')
   OR ("payment_status" = 'pendiente' AND "status" = 'confirmado');
--> statement-breakpoint
UPDATE "orders"
SET "status" = 'cancelado'
WHERE "payment_status" IN ('rechazado', 'reembolso')
  AND "status" = 'confirmado';
--> statement-breakpoint
ALTER TABLE "orders" ALTER COLUMN "inventory_committed" SET DEFAULT false;
