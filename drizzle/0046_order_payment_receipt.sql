-- Captura del pago (Yape o transferencia) que el cliente adjunta al número de operación.
ALTER TABLE "orders" ADD COLUMN IF NOT EXISTS "payment_receipt_key" text;
