ALTER TABLE "products" ADD COLUMN "image_gallery" text[] DEFAULT '{}' NOT NULL;
--> statement-breakpoint
UPDATE "products" SET "image_gallery" = ARRAY["image_src"] WHERE cardinality("image_gallery") = 0 AND "image_src" <> '';