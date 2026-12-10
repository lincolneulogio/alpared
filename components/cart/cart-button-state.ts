/** Estados del botón compacto de carrito en las tarjetas de producto. */
export type CartButtonState = "loading" | "disabled" | "idle" | "added" | "in-cart";

interface CartButtonInput {
  hasHydrated: boolean;
  inCartQty: number;
  disabled: boolean;
  /** true justo después de agregar, mientras el botón ignora clics. */
  settling: boolean;
}

/**
 * Lo que ya está en el carrito manda sobre la disponibilidad: un artículo agotado
 * que el cliente ya agregó debe poder quitarse.
 */
export function cartButtonState({ hasHydrated, inCartQty, disabled, settling }: CartButtonInput): CartButtonState {
  if (!hasHydrated) return "loading";
  if (inCartQty > 0) return settling ? "added" : "in-cart";
  return disabled ? "disabled" : "idle";
}
