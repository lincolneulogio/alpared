/**
 * Avisos de reposición: un visitante deja su correo en un artículo agotado y se le
 * escribe una sola vez cuando vuelve a estar disponible. Funciones puras.
 */

export interface StockState {
  isActive: boolean;
  availability: string;
  stock: number;
}

/** Misma regla que la tienda: lo bajo pedido siempre se puede pedir; lo demás necesita stock. */
export function isPurchasable(product: StockState): boolean {
  return product.isActive && (product.availability === "bajo-pedido" || product.stock > 0);
}

/** Días que se conservan los avisos ya enviados antes de borrar el correo. */
export const NOTIFIED_ALERT_RETENTION_DAYS = 30;
