"use client";

/**
 * @deprecated Usa `useFavoritesStore` de `@/lib/store` directamente.
 * Shim de compatibilidad — re-exporta desde Zustand store.
 */
export { useFavorites, useLocalFavoritesStore as useFavoritesStore } from "@/lib/store/favorites-store";

/**
 * FavoritesProvider stub — Zustand no requiere Context Provider.
 */
export function FavoritesProvider({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
