ALTER TABLE "orders" ADD COLUMN "confirmation_token_hash" text;
--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "internal_notes" text DEFAULT '' NOT NULL;
--> statement-breakpoint
CREATE UNIQUE INDEX "orders_confirmation_token_hash_unique" ON "orders" USING btree ("confirmation_token_hash");
