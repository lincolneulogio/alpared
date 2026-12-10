/**
 * Comprobantes de pago a productores. La carpeta identifica el pedido, la
 * línea y la parte del pago, de modo que el servidor puede comprobar que un
 * comprobante pertenece al pago que se está confirmando. Funciones puras.
 */

export type SupplierReceiptKind = "advance" | "balance";

export const SUPPLIER_RECEIPT_ROOT = "supplier-payment-receipts";

const ID_PATTERN = /^[a-zA-Z0-9_-]{1,128}$/;
const FILE_PATTERN = /^[a-zA-Z0-9_.-]{1,200}$/;

/** Carpeta del comprobante de un pago concreto. */
export function supplierReceiptFolder(orderId: string, itemId: string, kind: SupplierReceiptKind): string {
  if (!ID_PATTERN.test(orderId) || !ID_PATTERN.test(itemId)) {
    throw new RangeError("Identificador de pedido o línea no válido para un comprobante.");
  }
  return `${SUPPLIER_RECEIPT_ROOT}/${orderId}_${itemId}_${kind}`;
}

/** true si la clave del archivo se subió para ese pedido, línea y parte del pago. */
export function isReceiptForPayment(key: string, orderId: string, itemId: string, kind: SupplierReceiptKind): boolean {
  if (!ID_PATTERN.test(orderId) || !ID_PATTERN.test(itemId)) return false;
  const folder = `${supplierReceiptFolder(orderId, itemId, kind)}/`;
  return key.startsWith(folder) && FILE_PATTERN.test(key.slice(folder.length));
}
