/**
 * Cuenta del cliente ligada a la DB (React Query sobre /api/account/*).
 * Cada responsabilidad vive en `lib/store/account/`; este módulo las reúne
 * para mantener estable la ruta de importación.
 */
export type * from "./account/types";
export { useAccountProfile } from "./account/profile";
export { useAccountAddresses } from "./account/addresses";
export { useAccountNotifications } from "./account/notifications";
export { useAccountPrefs } from "./account/prefs";
export { useAccountOrders } from "./account/orders";
export { useAccount } from "./account/use-account";
