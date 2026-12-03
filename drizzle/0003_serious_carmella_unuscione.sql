CREATE TABLE "auth_bootstrap" (
	"key" text PRIMARY KEY NOT NULL,
	"assigned_user_id" text,
	"claimed_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "auth_bootstrap_assigned_user_id_unique" UNIQUE("assigned_user_id")
);
--> statement-breakpoint
ALTER TABLE "auth_bootstrap" ADD CONSTRAINT "auth_bootstrap_assigned_user_id_user_id_fk" FOREIGN KEY ("assigned_user_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
WITH first_registered_user AS (
  SELECT "id" FROM "user" ORDER BY "created_at", "id" LIMIT 1
), bootstrap_claim AS (
  INSERT INTO "auth_bootstrap" ("key", "assigned_user_id")
  SELECT 'initial-superadmin', "id" FROM first_registered_user
  ON CONFLICT ("key") DO NOTHING
  RETURNING "assigned_user_id"
)
UPDATE "user"
SET "role" = 'SUPERADMIN'
WHERE "id" IN (SELECT "assigned_user_id" FROM bootstrap_claim);