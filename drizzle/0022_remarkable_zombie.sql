CREATE TABLE "admin_module_permissions" (
	"module" text PRIMARY KEY NOT NULL,
	"staff_access" boolean NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
