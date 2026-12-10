"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/http";
import { useSessionStore } from "@/lib/store/session-store";
import type { AccountNotification } from "./types";

/** Notificaciones del cliente con marcado optimista de leídas. */
export function useAccountNotifications() {
  const { isLoggedIn, user, role } = useSessionStore();
  const queryClient = useQueryClient();
  const queryKey = ["account", user?.id, "notifications"] as const;
  const isCustomer = role === "CUSTOMER";

  const { data: notifications = [] } = useQuery<AccountNotification[]>({
    queryKey,
    queryFn: () => api.get("account/notifications").json<AccountNotification[]>(),
    enabled: isLoggedIn && isCustomer,
    staleTime: 30_000,
  });

  const unreadCount = notifications.filter((n) => n.unread).length;

  const { mutate: markRead } = useMutation({
    mutationFn: (id?: string) => api.put("account/notifications", { json: id ? { id } : {} }),
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey });
      const prev = queryClient.getQueryData<AccountNotification[]>(queryKey) ?? [];
      queryClient.setQueryData(
        queryKey,
        prev.map((n) => (id ? (n.id === id ? { ...n, unread: false } : n) : { ...n, unread: false }))
      );
      return { prev };
    },
    onError: (_e, _v, ctx) => {
      if (ctx?.prev) queryClient.setQueryData(queryKey, ctx.prev);
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey }),
  });

  return {
    notifications,
    unreadCount,
    markRead: (id: string) => markRead(id),
    markAllRead: () => markRead(undefined),
  };
}
