CREATE TYPE "public"."product_availability" AS ENUM ('disponible', 'bajo-pedido');
--> statement-breakpoint
CREATE TYPE "public"."product_type" AS ENUM ('animal-vivo', 'lana-vellon', 'fibra-procesada', 'otros');
--> statement-breakpoint
CREATE TABLE "categories" (
  "id" text PRIMARY KEY NOT NULL,
  "name" text NOT NULL,
  "slug" text NOT NULL,
  "description" text,
  "sort_order" integer DEFAULT 0 NOT NULL,
  "is_active" boolean DEFAULT true NOT NULL,
  "created_at" timestamp DEFAULT now() NOT NULL,
  "updated_at" timestamp DEFAULT now() NOT NULL,
  CONSTRAINT "categories_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "products" (
  "id" text PRIMARY KEY NOT NULL,
  "name" text NOT NULL,
  "slug" text NOT NULL,
  "description" text NOT NULL,
  "category_id" text NOT NULL,
  "price_cents" integer NOT NULL,
  "unit" text,
  "availability" "public"."product_availability" DEFAULT 'disponible' NOT NULL,
  "type" "public"."product_type" NOT NULL,
  "image_src" text NOT NULL,
  "sort_order" integer DEFAULT 0 NOT NULL,
  "is_active" boolean DEFAULT true NOT NULL,
  "created_at" timestamp DEFAULT now() NOT NULL,
  "updated_at" timestamp DEFAULT now() NOT NULL,
  CONSTRAINT "products_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
ALTER TABLE "products" ADD CONSTRAINT "products_category_id_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."categories"("id") ON DELETE restrict ON UPDATE no action;
--> statement-breakpoint
INSERT INTO "categories" ("id", "name", "slug", "sort_order") VALUES
  ('ovinos', 'Ovinos', 'ovinos', 0),
  ('camelidos', 'Camélidos', 'camelidos', 1),
  ('lana', 'Lana', 'lana', 2),
  ('fibra', 'Fibra', 'fibra', 3);
--> statement-breakpoint
INSERT INTO "products" ("id", "name", "slug", "description", "category_id", "price_cents", "unit", "availability", "type", "image_src", "sort_order") VALUES
  ('ovino-corriedale', 'Ovino Corriedale', 'ovino-corriedale', 'Excelente genética para reproducción y producción de lana.', 'ovinos', 120000, NULL, 'disponible', 'animal-vivo', '/images/auth-hero.jpg', 0),
  ('alpaca-huacaya', 'Alpaca Huacaya', 'alpaca-huacaya', 'Alpacas de alta calidad genética y fibra fina.', 'camelidos', 250000, NULL, 'disponible', 'animal-vivo', '/images/auth-hero.jpg', 1),
  ('vellon-alpaca', 'Vellón de alpaca', 'vellon-alpaca', 'Fibra suave y de alta calidad para la industria textil.', 'lana', 8000, '/kg', 'bajo-pedido', 'lana-vellon', '/images/auth-hero.jpg', 2),
  ('fibra-clasificada', 'Fibra clasificada', 'fibra-clasificada', 'Fibra natural de alpaca en diferentes colores.', 'fibra', 6500, '/kg', 'disponible', 'fibra-procesada', '/images/auth-hero.jpg', 3),
  ('llama-chaku', 'Llama Ch''aku', 'llama-chaku', 'Llamas adaptadas a la altura, ideales para reproducción.', 'camelidos', 180000, NULL, 'disponible', 'animal-vivo', '/images/auth-hero.jpg', 4),
  ('ovino-hampshire', 'Ovino Hampshire', 'ovino-hampshire', 'Línea seleccionada para producción de carne y lana.', 'ovinos', 140000, NULL, 'disponible', 'animal-vivo', '/images/auth-hero.jpg', 5),
  ('vellon-ovino', 'Vellón de ovino', 'vellon-ovino', 'Lana natural clasificada de ovino.', 'lana', 4500, '/kg', 'disponible', 'lana-vellon', '/images/auth-hero.jpg', 6),
  ('hilo-alpaca', 'Hilo de alpaca', 'hilo-alpaca', 'Hilo artesanal de alpaca, ideal para tejidos.', 'fibra', 12000, '/kg', 'disponible', 'fibra-procesada', '/images/auth-hero.jpg', 7),
  ('alpaca-suri', 'Alpaca Suri', 'alpaca-suri', 'Ejemplares Suri de fibra lustrosa y larga.', 'camelidos', 280000, NULL, 'bajo-pedido', 'animal-vivo', '/images/auth-hero.jpg', 8),
  ('lana-merino', 'Lana Merino', 'lana-merino', 'Vellón fino Merino para hilandería premium.', 'lana', 9500, '/kg', 'disponible', 'lana-vellon', '/images/auth-hero.jpg', 9),
  ('ovino-corriedale-reproductor', 'Reproductor Corriedale', 'reproductor-corriedale', 'Macho reproductor con registro y pedigree.', 'ovinos', 200000, NULL, 'disponible', 'animal-vivo', '/images/auth-hero.jpg', 10),
  ('fibra-baby-alpaca', 'Fibra Baby Alpaca', 'fibra-baby-alpaca', 'La fibra más fina, clasificada a mano.', 'fibra', 18000, '/kg', 'bajo-pedido', 'fibra-procesada', '/images/auth-hero.jpg', 11);
