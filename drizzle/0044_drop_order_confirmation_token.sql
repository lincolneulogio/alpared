-- La confirmación del pedido exige la sesión del dueño; el token del enlace ya no se usa.
DROP INDEX IF EXISTS "orders_confirmation_token_hash_unique";
--> statement-breakpoint
ALTER TABLE "orders" DROP COLUMN IF EXISTS "confirmation_token_hash";
