-- Los certificados guardan la clave del archivo en UploadThing para poder borrarlo.
-- La tabla está vacía en todos los entornos; si no lo estuviera, la migración se cancela.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM "product_certificates") THEN
    RAISE EXCEPTION 'product_certificates tiene filas sin clave de archivo; migración cancelada';
  END IF;
END $$;
--> statement-breakpoint
ALTER TABLE "product_certificates" ADD COLUMN "file_key" text NOT NULL;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "product_certificates_product_id_idx" ON "product_certificates" USING btree ("product_id");
