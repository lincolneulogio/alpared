-- AlpaRed solo vende ovinos y alpacas: se retiran la lana y la fibra.
-- Se desactivan (no se borran) para conservar los pedidos e históricos antiguos;
-- pueden reactivarse desde el panel si hiciera falta.
UPDATE "categories"
SET "is_active" = false
WHERE "slug" IN ('lana', 'fibra');
--> statement-breakpoint
UPDATE "products"
SET "is_active" = false
WHERE "type" IN ('lana-vellon', 'fibra-procesada')
   OR "category_id" IN (SELECT "id" FROM "categories" WHERE "slug" IN ('lana', 'fibra'));
--> statement-breakpoint
-- La sección se muestra como "Alpacas"; el slug "camelidos" se mantiene para no romper enlaces.
-- Solo se renombra si el equipo no le había puesto otro nombre.
UPDATE "categories"
SET "name" = 'Alpacas'
WHERE "slug" = 'camelidos' AND "name" = 'Camélidos';
--> statement-breakpoint
UPDATE "categories"
SET "description" = 'Alpacas Huacaya y Suri de proveedores seleccionados de los Andes.'
WHERE "slug" = 'camelidos' AND "description" ILIKE '%llama%';
