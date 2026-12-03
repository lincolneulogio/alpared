DELETE FROM "user_favorites" a
USING "user_favorites" b
WHERE a."user_id" = b."user_id"
  AND a."product_id" = b."product_id"
  AND a.ctid > b.ctid;
--> statement-breakpoint
CREATE UNIQUE INDEX "user_favorites_user_product_unique" ON "user_favorites" USING btree ("user_id","product_id");