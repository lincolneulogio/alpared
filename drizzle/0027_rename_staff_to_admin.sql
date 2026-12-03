-- Migración para renombrar STAFF a ADMIN (idempotente)
-- Si STAFF existe, lo renombra a ADMIN
-- Si ADMIN ya existe, no hace nada
DO $$
BEGIN
  BEGIN
    ALTER TYPE "user_role" RENAME VALUE 'STAFF' TO 'ADMIN';
  EXCEPTION WHEN OTHERS THEN
    -- Si falla (porque STAFF no existe o ADMIN ya existe), ignoramos
    NULL;
  END;
END $$;
