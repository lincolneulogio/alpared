-- Retira el modelo antiguo (inventario propio, comprobantes fiscales y cupones)
-- y la tabla supplier_products, que ninguna pantalla usa. Todos los pedidos son
-- bajo pedido. Si hubiera datos del modelo antiguo, la migración se cancela.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM "orders" WHERE "sourcing_status" IS NULL) THEN
    RAISE EXCEPTION 'Hay pedidos del modelo antiguo (sourcing_status NULL); migración cancelada';
  END IF;
  IF EXISTS (SELECT 1 FROM "orders" WHERE "coupon_code" IS NOT NULL OR "fiscal_number" IS NOT NULL) THEN
    RAISE EXCEPTION 'Hay pedidos con cupón o comprobante fiscal; migración cancelada';
  END IF;
  IF EXISTS (SELECT 1 FROM "coupons") OR EXISTS (SELECT 1 FROM "supplier_products")
    OR EXISTS (SELECT 1 FROM "inventory_movements") OR EXISTS (SELECT 1 FROM "fiscal_series") THEN
    RAISE EXCEPTION 'Las tablas a eliminar tienen datos; migración cancelada';
  END IF;
END $$;
--> statement-breakpoint
DROP TABLE IF EXISTS "coupons";
--> statement-breakpoint
DROP TABLE IF EXISTS "supplier_products";
--> statement-breakpoint
DROP TABLE IF EXISTS "inventory_movements";
--> statement-breakpoint
DROP TABLE IF EXISTS "inventory_settings";
--> statement-breakpoint
DROP TABLE IF EXISTS "fiscal_series";
--> statement-breakpoint
DROP TYPE IF EXISTS "inventory_movement_type";
--> statement-breakpoint
ALTER TABLE "orders" DROP COLUMN IF EXISTS "inventory_committed";
--> statement-breakpoint
ALTER TABLE "orders" DROP COLUMN IF EXISTS "fiscal_series";
--> statement-breakpoint
ALTER TABLE "orders" DROP COLUMN IF EXISTS "fiscal_number";
--> statement-breakpoint
ALTER TABLE "orders" DROP COLUMN IF EXISTS "coupon_code";
--> statement-breakpoint
ALTER TABLE "orders" ALTER COLUMN "sourcing_status" SET DEFAULT 'pendiente';
--> statement-breakpoint
ALTER TABLE "orders" ALTER COLUMN "sourcing_status" SET NOT NULL;
