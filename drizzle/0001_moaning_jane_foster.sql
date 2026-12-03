CREATE TYPE "public"."user_role" AS ENUM('CUSTOMER', 'STAFF', 'SUPERADMIN');--> statement-breakpoint
ALTER TABLE "user" ALTER COLUMN "role" DROP DEFAULT;--> statement-breakpoint
ALTER TABLE "user" ALTER COLUMN "role" SET DATA TYPE "public"."user_role" USING "role"::"public"."user_role";--> statement-breakpoint
ALTER TABLE "user" ALTER COLUMN "role" SET DEFAULT 'CUSTOMER'::"public"."user_role";