/**
 * Comprobante de pago del cliente (Yape o transferencia): número de operación y,
 * opcionalmente, la captura. La captura es privada y vive en una carpeta por pedido,
 * de modo que el servidor puede comprobar que pertenece al pedido que se paga.
 * Funciones puras.
 */

export const CUSTOMER_RECEIPT_ROOT = "customer-payment-receipts";

const ID_PATTERN = /^[a-zA-Z0-9_-]{1,128}$/;
const FILE_PATTERN = /^[a-zA-Z0-9_.-]{1,200}$/;

export interface PaymentProofOrder {
  sourcingStatus: string;
  status: string;
  paymentStatus: string;
  paymentMethod: string;
}

/** El cliente puede informar su pago cuando ya se confirmó la disponibilidad y el adelanto sigue pendiente. */
export function acceptsPaymentProof(order: PaymentProofOrder): boolean {
  return order.sourcingStatus === "confirmado"
    && order.status === "pendiente"
    && order.paymentStatus === "pendiente"
    && (order.paymentMethod === "yape" || order.paymentMethod === "transferencia");
}

export function customerReceiptFolder(orderId: string): string {
  if (!ID_PATTERN.test(orderId)) throw new RangeError("Identificador de pedido no válido para un comprobante.");
  return `${CUSTOMER_RECEIPT_ROOT}/${orderId}`;
}

/** true si la clave del archivo se subió para ese pedido. */
export function isCustomerReceiptKeyFor(key: string, orderId: string): boolean {
  if (!ID_PATTERN.test(orderId)) return false;
  const folder = `${customerReceiptFolder(orderId)}/`;
  return key.startsWith(folder) && FILE_PATTERN.test(key.slice(folder.length));
}
