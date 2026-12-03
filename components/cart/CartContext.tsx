"use client";

/**
 * @deprecated Usa `useCartStore` de `@/lib/store` directamente.
 * Shim de compatibilidad — re-exporta desde Zustand store.
 */
export {
  useCart,
  useCartStore,
  formatPEN,
  type CartLine,
  type CartLineDetailed,
  type BuyerInfo,
  type ShippingInfo,
  type PaymentMethod,
  type PlacedOrder,
} from "@/lib/store/cart-store";

/**
 * CartProvider stub — Zustand no requiere Context Provider.
 */
export function CartProvider({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}