ALTER TABLE "orders" ALTER COLUMN "status" SET DEFAULT 'pendiente';
--> statement-breakpoint
UPDATE "orders"
SET "status" = 'pendiente'
WHERE "payment_status" = 'pendiente'
  AND "status" = 'confirmado'
  AND "inventory_committed" = false;
