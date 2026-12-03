-- Remove seed/test products
DELETE FROM "products" WHERE "id" IN (
  'ovino-corriedale',
  'alpaca-huacaya',
  'vellon-alpaca',
  'fibra-clasificada',
  'llama-chaku',
  'ovino-hampshire',
  'vellon-ovino',
  'hilo-alpaca',
  'alpaca-suri',
  'lana-merino',
  'ovino-corriedale-reproductor',
  'fibra-baby-alpaca'
);
