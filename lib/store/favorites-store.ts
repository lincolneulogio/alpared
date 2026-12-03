/**
 * Store de favoritos ligado a la cuenta del usuario en DB.
 * - Usuario autenticado: lee/escribe en /api/account/favorites
 * - Usuario anónimo: comportamiento anterior con localStorage
 *
 * Usa React Query para cache + optimistic updates.
 */
"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";

import { api } from "@/lib/http";
import { useSessionStore } from "@/lib/store/session-store";

/* ─── Local (anónimo) store ─────────────────────────────────────────────── */

interface LocalFavoritesState {
  favorites: string[];
  toggle: (id: string) => void;
  isFavorite: (id: string) => boolean;
}

const useLocalFavoritesStore = create<LocalFavoritesState>()(
  persist(
    (set, get) => ({
      favorites: [],
      isFavorite: (id) => get().favorites.includes(id),
      toggle: (id) =>
        set((s) => ({
          favorites: s.favorites.includes(id)
            ? s.favorites.filter((f) => f !== id)
            : [id, ...s.favorites],
        })),
    }),
    {
      name: "pp-favorites-store",
      storage: createJSONStorage(() => localStorage),
      version: 2,
    },
  ),
);

/* ─── DB (autenticado) hook ──────────────────────────────────────────────── */

function useDbFavorites(userId: string | undefined) {
  const queryClient = useQueryClient();
  const queryKey = ["account", userId, "favorites"] as const;

  const favoritesQuery = useQuery<string[]>({
    queryKey,
    queryFn: () => api.get("account/favorites").json<string[]>(),
    enabled: Boolean(userId),
    staleTime: 60_000,
  });
  const { data: favorites = [] } = favoritesQuery;

  const { mutate: toggle } = useMutation({
    mutationFn: (productId: string) =>
      api
        .post("account/favorites", { json: { productId } })
        .json<{ productId: string; favorite: boolean }>(),
    onMutate: async (productId) => {
      await queryClient.cancelQueries({ queryKey });
      const prev = queryClient.getQueryData<string[]>(queryKey) ?? [];
      const next = prev.includes(productId)
        ? prev.filter((id) => id !== productId)
        : [productId, ...prev];
      queryClient.setQueryData(queryKey, next);
      return { prev };
    },
    onError: (_err, _productId, ctx) => {
      if (ctx?.prev) queryClient.setQueryData(queryKey, ctx.prev);
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey }),
  });

  return {
    favorites,
    isLoading: Boolean(userId) && favoritesQuery.isPending,
    isFavorite: (id: string) => favorites.includes(id),
    toggle: (id: string) => toggle(id),
  };
}

/* ─── Unified hook ───────────────────────────────────────────────────────── */

export function useFavorites() {
  const { isLoggedIn, user } = useSessionStore();
  const db = useDbFavorites(user?.id);
  const local = useLocalFavoritesStore();

  if (isLoggedIn) return db;
  return { ...local, isLoading: false };
}

export { useLocalFavoritesStore };
