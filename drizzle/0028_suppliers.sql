CREATE TABLE "suppliers" (
  "id" text PRIMARY KEY NOT NULL,
  "name" text NOT NULL,
  "phone" text DEFAULT '' NOT NULL,
  "email" text DEFAULT '' NOT NULL,
  "location" text DEFAULT '' NOT NULL,
  "notes" text DEFAULT '' NOT NULL,
  "is_active" boolean DEFAULT true NOT NULL,
  "created_at" timestamp DEFAULT now() NOT NULL,
  "updated_at" timestamp DEFAULT now() NOT NULL
);
