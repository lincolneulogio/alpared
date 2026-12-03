ALTER TABLE "products" ALTER COLUMN "availability" SET DEFAULT 'bajo-pedido';
--> statement-breakpoint
-- Products marked "disponible" with no units anywhere were unsellable ("Agotado"); in the intermediary model they are bought on demand.
UPDATE "products" SET "availability" = 'bajo-pedido'
WHERE "availability" = 'disponible'
  AND "stock" = 0
  AND NOT EXISTS (
    SELECT 1 FROM "product_variants" v
    WHERE v."product_id" = "products"."id" AND v."is_active" = true AND v."stock" > 0
  );
