ALTER TABLE "product_reviews" ADD COLUMN IF NOT EXISTS "is_visible" boolean DEFAULT true NOT NULL;
--> statement-breakpoint
ALTER TABLE "product_reviews" ADD COLUMN IF NOT EXISTS "admin_reply" text;
--> statement-breakpoint
ALTER TABLE "product_reviews" ADD COLUMN IF NOT EXISTS "admin_replied_at" timestamp;
