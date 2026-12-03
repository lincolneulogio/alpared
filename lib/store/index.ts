/**
 * Barrel de stores Zustand.
 * Importa desde aquí en lugar de archivos individuales.
 *
 * @example
 *   import { useCartStore } from "@/lib/store";
 */
export { useCartStore, useCart, formatPEN } from "./cart-store";
export type { CartLine, CartLineDetailed, BuyerInfo, ShippingInfo, PaymentMethod, PlacedOrder } from "./cart-store";

export { useSessionStore, useSession, ROLE_META } from "./session-store";
export type { UserRole } from "./session-store";

export { useFavorites, useLocalFavoritesStore } from "./favorites-store";

export {
  useAccount,
  useAccountProfile,
  useAccountAddresses,
  useAccountNotifications,
  useAccountPrefs,
  useAccountOrders,
} from "./account-store";
export type {
  AccountAddress,
  AccountNotification,
  AccountOrder,
  OrderStatus,
} from "./account-store";
