"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/http";
import { useSessionStore } from "@/lib/store/session-store";

/** Preferencias de avisos del cliente (guardado optimista). */
const DEFAULT_PREFS: Record<string, boolean> = { estado: true, promos: false, nuevos: false, fundo: false };

export function useAccountPrefs() {
  const { isLoggedIn, user, role } = useSessionStore();
  const queryClient = useQueryClient();
  const queryKey = ["account", user?.id, "prefs"] as const;

  const { data: prefs = DEFAULT_PREFS } = useQuery<Record<string, boolean>>({
    queryKey,
    queryFn: () => api.get("account/prefs").json<Record<string, boolean>>(),
    enabled: isLoggedIn && role === "CUSTOMER",
    staleTime: 60_000,
  });

  const { mutate: savePrefs } = useMutation({
    mutationFn: (p: Record<string, boolean>) => api.put("account/prefs", { json: p }).json<Record<string, boolean>>(),
    onMutate: async (p) => {
      await queryClient.cancelQueries({ queryKey });
      const prev = queryClient.getQueryData(queryKey);
      queryClient.setQueryData(queryKey, p);
      return { prev };
    },
    onError: (_e, _v, ctx) => {
      if (ctx?.prev) queryClient.setQueryData(queryKey, ctx.prev);
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey }),
  });

  const togglePref = (id: string) => {
    const next = { ...prefs, [id]: !prefs[id] };
    savePrefs(next);
  };

  return { prefs, togglePref };
}
