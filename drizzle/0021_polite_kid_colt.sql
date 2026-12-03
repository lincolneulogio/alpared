ALTER TABLE "user_prefs" ALTER COLUMN "prefs" SET DEFAULT '{"estado":true,"promos":false,"nuevos":false,"fundo":false}'::jsonb;--> statement-breakpoint
ALTER TABLE "user_notifications" ADD COLUMN "href" text;--> statement-breakpoint
ALTER TABLE "newsletter_campaigns" ADD COLUMN "notification_type" text DEFAULT 'promociones' NOT NULL;