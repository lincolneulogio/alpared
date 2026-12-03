CREATE TABLE "staff_invitation" (
  "id" text PRIMARY KEY NOT NULL,
  "name" text NOT NULL,
  "email" text NOT NULL,
  "token_hash" text NOT NULL,
  "invited_by" text NOT NULL,
  "expires_at" timestamp NOT NULL,
  "created_at" timestamp DEFAULT now() NOT NULL,
  CONSTRAINT "staff_invitation_email_unique" UNIQUE("email"),
  CONSTRAINT "staff_invitation_token_hash_unique" UNIQUE("token_hash"),
  CONSTRAINT "staff_invitation_invited_by_user_id_fk" FOREIGN KEY ("invited_by") REFERENCES "public"."user"("id") ON DELETE RESTRICT ON UPDATE NO ACTION
);
