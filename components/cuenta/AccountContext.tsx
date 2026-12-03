"use client";

/**
 * @deprecated Usa los hooks de `@/lib/store/account-store` directamente.
 * Shim de compatibilidad — re-exporta desde el nuevo store basado en React Query.
 */
export {
  useAccount,
  useAccountProfile,
  useAccountAddresses,
  useAccountNotifications,
  useAccountPrefs,
  useAccountOrders,
} from "@/lib/store/account-store";

/**
 * AccountProvider stub — React Query no requiere Context Provider adicional.
 */
export function AccountProvider({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
