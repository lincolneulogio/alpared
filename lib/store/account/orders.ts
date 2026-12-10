"use client";

import { useCallback } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/http";
import { useSessionStore } from "@/lib/store/session-store";
import type { AccountOrder } from "./types";

/**
 * Pedidos del cliente autenticado (solo lectura). El equipo usa los hooks
 * paginados de `components/admin/views/orders/useAdminOrders`.
 */
export function useAccountOrders({ enabled = true }: { enabled?: boolean } = {}) {
  const { isLoggedIn, user, role } = useSessionStore();

  const { data: orders = [], isLoading } = useQuery<AccountOrder[]>({
    queryKey: ["account", user?.id, "orders"],
    queryFn: () => api.get("account/orders").json<AccountOrder[]>(),
    enabled: isLoggedIn && role === "CUSTOMER" && enabled,
    staleTime: 30_000,
  });

  const getOrder = useCallback((id: string) => orders.find((o) => o.id === id), [orders]);

  return { orders, isLoading, getOrder };
}
