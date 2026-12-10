"use client";

import { useCallback } from "react";
import { keepPreviousData, useMutation, useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";

import { api } from "@/lib/http";
import {
  ORDER_PAGE_SIZE_MAX,
  toOrderSearchParams,
  type AdminOrderListParams,
  type AdminOrderPage,
} from "@/lib/admin/orders/list-query";
import type { AdminOrderSummary } from "@/lib/admin/orders/summary";
import type { AccountOrder, AccountPaymentUpdate, AccountShipmentUpdate } from "@/lib/store/account-store";

/** Raíz de caché de pedidos del panel: cualquier cambio la invalida entera. */
export const ADMIN_ORDERS_KEY = ["admin", "orders"] as const;

export type AdminOrderSummaryData = Omit<AdminOrderSummary, "recent"> & { recent: AccountOrder[] };

const fetchPage = (params: AdminOrderListParams) =>
  api.get("admin/orders", { searchParams: toOrderSearchParams(params) }).json<AdminOrderPage<AccountOrder>>();

/** Una página del listado, filtrada y ordenada en el servidor. Mantiene la anterior mientras carga. */
export function useAdminOrderPage(params: AdminOrderListParams, { enabled = true }: { enabled?: boolean } = {}) {
  const search = toOrderSearchParams(params).toString();
  const query = useQuery({
    queryKey: [...ADMIN_ORDERS_KEY, "list", search],
    queryFn: () => fetchPage(params),
    enabled,
    staleTime: 15_000,
    placeholderData: keepPreviousData,
  });
  return {
    orders: query.data?.items ?? [],
    total: query.data?.total ?? 0,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    isError: query.isError,
  };
}

export function useAdminOrder(id: string) {
  const query = useQuery({
    queryKey: [...ADMIN_ORDERS_KEY, "detail", id],
    queryFn: () => api.get(`admin/orders/${encodeURIComponent(id)}`).json<AccountOrder>(),
    retry: 1,
  });
  return { order: query.data, isLoading: query.isLoading, isError: query.isError };
}

export function useAdminOrderSummary(enabled = true, scope: "orders" | "shipping" = "orders") {
  const query = useQuery({
    queryKey: [...ADMIN_ORDERS_KEY, "summary", scope],
    queryFn: () => api.get("admin/orders/summary", { searchParams: { scope } }).json<AdminOrderSummaryData>(),
    enabled,
    staleTime: 30_000,
  });
  return { summary: query.data, isLoading: query.isLoading, isError: query.isError };
}

/** Todas las filas que cumplen los filtros, en tandas, para exportar a Excel. */
export async function fetchAllAdminOrders(params: AdminOrderListParams): Promise<AccountOrder[]> {
  const rows: AccountOrder[] = [];
  for (let page = 1; ; page += 1) {
    const result = await fetchPage({ ...params, page, pageSize: ORDER_PAGE_SIZE_MAX });
    rows.push(...result.items);
    if (result.items.length === 0 || rows.length >= result.total) return rows;
  }
}

/** Aplica un cambio local a las páginas y al detalle en caché (actualización optimista). */
function patchCachedOrder(queryClient: QueryClient, id: string, patch: Partial<AccountOrder>): void {
  queryClient.setQueriesData({ queryKey: ADMIN_ORDERS_KEY }, (data: unknown) => {
    if (!data || typeof data !== "object") return data;
    if ("items" in data && Array.isArray((data as AdminOrderPage<AccountOrder>).items)) {
      const page = data as AdminOrderPage<AccountOrder>;
      return { ...page, items: page.items.map((order) => (order.id === id ? { ...order, ...patch } : order)) };
    }
    if ("id" in data && (data as AccountOrder).id === id) return { ...(data as AccountOrder), ...patch };
    return data;
  });
}

/** Acciones del equipo sobre un pedido; al terminar refrescan listados, detalle y resumen. */
export function useAdminOrderActions() {
  const queryClient = useQueryClient();
  const refresh = () => queryClient.invalidateQueries({ queryKey: ADMIN_ORDERS_KEY });

  const { mutateAsync: setStatus } = useMutation({
    mutationFn: ({ id, status }: { id: string; status: AccountOrder["status"] }) =>
      api.put("admin/orders", { json: { id, status } }).json<{ id: string; status: AccountOrder["status"] }>(),
    onMutate: async ({ id, status }) => {
      await queryClient.cancelQueries({ queryKey: ADMIN_ORDERS_KEY });
      const snapshot = queryClient.getQueriesData({ queryKey: ADMIN_ORDERS_KEY });
      patchCachedOrder(queryClient, id, { status });
      return { snapshot };
    },
    onError: (_error, _variables, context) => {
      for (const [key, data] of context?.snapshot ?? []) queryClient.setQueryData(key, data);
    },
    onSettled: refresh,
  });

  const { mutateAsync: setPayment } = useMutation({
    mutationFn: ({ id, payment }: { id: string; payment: AccountPaymentUpdate }) =>
      api.patch("admin/orders", { json: { id, payment } }).json(),
    onSettled: refresh,
  });

  const { mutateAsync: setShipment } = useMutation({
    mutationFn: ({ id, shipment, notifyCustomer }: { id: string; shipment: AccountShipmentUpdate; notifyCustomer: boolean }) =>
      api.patch("admin/orders", { json: { id, shipment, notifyCustomer } }).json(),
    onSettled: refresh,
  });

  const { mutateAsync: setNotes } = useMutation({
    mutationFn: ({ id, internalNotes }: { id: string; internalNotes: string }) =>
      api.patch("admin/orders", { json: { id, internalNotes } }).json<{ id: string; internalNotes: string }>(),
    onSuccess: (updated) => patchCachedOrder(queryClient, updated.id, { internalNotes: updated.internalNotes }),
    onSettled: refresh,
  });

  /* Identidades estables: se usan como dependencias de columnas memoizadas. */
  return {
    updateOrderStatus: useCallback((id: string, status: AccountOrder["status"]) => setStatus({ id, status }), [setStatus]),
    updateOrderPayment: useCallback((id: string, payment: AccountPaymentUpdate) => setPayment({ id, payment }), [setPayment]),
    updateOrderShipment: useCallback(
      (id: string, shipment: AccountShipmentUpdate, notifyCustomer = false) => setShipment({ id, shipment, notifyCustomer }),
      [setShipment],
    ),
    updateOrderNotes: useCallback((id: string, internalNotes: string) => setNotes({ id, internalNotes }), [setNotes]),
  };
}
