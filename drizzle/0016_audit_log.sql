CREATE TABLE "audit_log" (
  "id" text PRIMARY KEY NOT NULL,
  "actor_id" text,
  "actor_name" text NOT NULL,
  "action" text NOT NULL,
  "module" text NOT NULL,
  "created_at" timestamp DEFAULT now() NOT NULL,
  CONSTRAINT "audit_log_actor_id_user_id_fk" FOREIGN KEY ("actor_id") REFERENCES "public"."user"("id") ON DELETE SET NULL ON UPDATE NO ACTION
);
--> statement-breakpoint
CREATE INDEX "audit_log_created_at_idx" ON "audit_log" USING btree ("created_at");
