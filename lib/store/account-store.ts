/**
 * Store de cuenta del usuario ligado a la DB.
 * - Usuario autenticado: lee/escribe en /api/account/*
 * - Mantiene los datos reales de sesión (nombre, email) vía better-auth
 *
 * Pedidos, direcciones, notificaciones y prefs se leen desde la API.
 * useCartStore.lastOrder se mantiene como fallback solo para el pedido recién hecho.
 */
"use client";

import { useCallback } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/http";
import { useSessionStore } from "@/lib/store/session-store";

/* ─── Types ──────────────────────────────────────────────────────────────── */

export type OrderStatus = "pendiente" | "confirmado" | "preparando" | "en-camino" | "entregado" | "cancelado";
export type PaymentStatus = "pendiente" | "confirmado" | "rechazado" | "reembolso";
export type ShipmentStatus = "pendiente" | "preparando" | "en-ruta" | "entregado" | "incidencia";

export interface AccountPaymentUpdate {
  status?: PaymentStatus;
  reference?: string;
  rejectReason?: string;
  /** Obligatorio al reembolsar. */
  refundReason?: string;
  /** Reembolso con pagos a productores ya hechos: el equipo asume ese importe. */
  acknowledgeSupplierPayments?: boolean;
}

export interface AccountShipmentUpdate {
  carrier: string;
  tracking: string;
  status: ShipmentStatus;
}

export interface AccountProfile {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  phoneNumber: string | null;
  image: string | null;
}

export interface AccountAddress {
  id: string;
  label: string;
  address: string;
  district: string;
  province: string;
  department: string;
  principal: boolean;
  createdAt: string;
}

export type AccountNotificationType = "pedidos" | "promociones" | "novedades" | "fundo" | "sistema";

export interface AccountNotification {
  id: string;
  title: string;
  text: string;
  type: AccountNotificationType;
  unread: boolean;
  orderId?: string | null;
  href?: string | null;
  createdAt: string;
}

export interface AccountOrder {
  id: string;
  number: string;
  status: OrderStatus;
  dateISO: string;
  dateLabel: string;
  subtotal: number;
  discount?: number;
  taxBase?: number;
  igv?: number;
  shipping: number;
  total: number;
  documentKind?: string;
  buyerDni?: string;
  buyerRuc?: string;
  buyerBusinessName?: string;
  fiscalSeries?: string | null;
  fiscalNumber?: number | null;
  shippingMethod: string;
  payment: string;
  paymentStatus: PaymentStatus;
  sourcingStatus?: "pendiente" | "confirmado" | null;
  cardAttemptStatus?: "procesando" | "revision" | null;
  paymentReference: string | null;
  paymentRejectReason: string | null;
  paidAt: string | null;
  /** Adelanto del 50 %; null en pedidos antiguos pagados al 100 %. */
  deposit?: number | null;
  balanceStatus?: "pendiente" | "confirmado";
  balanceReference?: string | null;
  balancePaidAt?: string | null;
  /** Solo para el equipo: flete y SENASA reales del pedido. */
  logisticsCost?: number | null;
  internalNotes?: string;
  shipmentCarrier: string | null;
  shipmentTracking: string | null;
  shipmentStatus: ShipmentStatus;
  buyerName: string;
  buyerPhone: string;
  address: string;
  shippingDepartment: string;
  shippingProvince: string;
  shippingDistrict: string;
  lines: {
    productId: string;
    productName: string;
    qty: number;
    unitPriceCents: number;
    lineTotalCents: number;
    imageSrc: string;
    categorySlug: string;
    /** Solo para el equipo: costo unitario acordado con el proveedor. */
    supplierUnitCostCents?: number | null;
    supplierPurchasedAt?: string | null;
    supplierBalancePaidAt?: string | null;
  }[];
}

/* ─── Profile ────────────────────────────────────────────────────────────── */

export function useAccountProfile() {
  const { user: sessionUser, role } = useSessionStore();
  const queryClient = useQueryClient();
  const queryKey = ["account", sessionUser?.id, "profile"] as const;

  const { data: profile } = useQuery({
    queryKey,
    queryFn: () => api.get("account/profile").json<AccountProfile>(),
    enabled: Boolean(sessionUser) && role === "CUSTOMER",
    staleTime: 30_000,
  });

  const { mutateAsync: updateProfile, isPending: saving } = useMutation({
    mutationFn: (data: { name?: string; phoneNumber?: string }) =>
      api.put("account/profile", { json: data }).json<AccountProfile>(),
    onSuccess: (updated) => {
      queryClient.setQueryData(queryKey, updated);
    },
  });

  const user = profile ?? {
    id: sessionUser?.id ?? "",
    name: sessionUser?.name ?? "",
    email: sessionUser?.email ?? "",
    phoneNumber: (sessionUser as { phoneNumber?: string } | null)?.phoneNumber ?? null,
    image: sessionUser?.image ?? null,
    emailVerified: (sessionUser as { emailVerified?: boolean } | null)?.emailVerified ?? false,
  };

  return { user, updateProfile, saving };
}

/* ─── Addresses ──────────────────────────────────────────────────────────── */

export function useAccountAddresses() {
  const { isLoggedIn, user, role } = useSessionStore();
  const queryClient = useQueryClient();
  const queryKey = ["account", user?.id, "addresses"] as const;

  const { data: addresses = [], isLoading } = useQuery<AccountAddress[]>({
    queryKey,
    queryFn: () => api.get("account/addresses").json<AccountAddress[]>(),
    enabled: isLoggedIn && role === "CUSTOMER",
    staleTime: 30_000,
  });

  const refetch = () => queryClient.invalidateQueries({ queryKey });

  const { mutateAsync: saveAddress } = useMutation({
    mutationFn: (addr: Partial<AccountAddress> & { address: string; district: string; province: string; department: string }) =>
      addr.id
        ? api.put("account/addresses", { json: addr }).json<AccountAddress>()
        : api.post("account/addresses", { json: addr }).json<AccountAddress>(),
    onSuccess: () => refetch(),
  });

  const { mutateAsync: removeAddress } = useMutation({
    mutationFn: (id: string) => api.delete(`account/addresses?id=${id}`),
    onSuccess: () => refetch(),
  });

  const { mutateAsync: setPrincipal } = useMutation({
    mutationFn: (id: string) => {
      const addr = addresses.find((a) => a.id === id);
      if (!addr) throw new Error("Dirección no encontrada");
      return api.put("account/addresses", { json: { ...addr, principal: true } }).json<AccountAddress>();
    },
    onSuccess: () => refetch(),
  });

  return { addresses, isLoading, saveAddress, removeAddress, setPrincipal };
}

/* ─── Notifications ──────────────────────────────────────────────────────── */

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

/* ─── Prefs ──────────────────────────────────────────────────────────────── */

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

/* ─── Orders ─────────────────────────────────────────────────────────────── */

export function useAccountOrders({ enabled = true }: { enabled?: boolean } = {}) {
  const { isLoggedIn, user, role } = useSessionStore();
  const queryClient = useQueryClient();
  const queryKey = ["account", user?.id, "orders"] as const;
  const isStaff = role === "ADMIN" || role === "SUPERADMIN";

  const { data: orders = [], isLoading } = useQuery<AccountOrder[]>({
    queryKey,
    queryFn: () => api.get(isStaff ? "admin/orders" : "account/orders").json<AccountOrder[]>(),
    enabled: isLoggedIn && enabled,
    staleTime: 30_000,
  });

  const { mutateAsync: setOrderStatus } = useMutation({
    mutationFn: ({ id, status }: { id: string; status: AccountOrder["status"] }) =>
      api.put("admin/orders", { json: { id, status } }).json<{ id: string; status: AccountOrder["status"] }>(),
    onMutate: async ({ id, status }) => {
      await queryClient.cancelQueries({ queryKey });
      const previous = queryClient.getQueryData<AccountOrder[]>(queryKey) ?? [];
      queryClient.setQueryData(
        queryKey,
        previous.map((order) => order.id === id ? { ...order, status } : order),
      );
      return { previous };
    },
    onError: (_error, _variables, context) => {
      if (context?.previous) queryClient.setQueryData(queryKey, context.previous);
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey }),
  });

  const { mutateAsync: updatePayment } = useMutation({
    mutationFn: ({ id, payment }: { id: string; payment: AccountPaymentUpdate }) =>
      api.patch("admin/orders", { json: { id, payment } }).json(),
    onSettled: () => queryClient.invalidateQueries({ queryKey }),
  });

  const { mutateAsync: updateShipment } = useMutation({
    mutationFn: ({ id, shipment, notifyCustomer }: { id: string; shipment: AccountShipmentUpdate; notifyCustomer: boolean }) =>
      api.patch("admin/orders", { json: { id, shipment, notifyCustomer } }).json(),
    onSettled: () => queryClient.invalidateQueries({ queryKey }),
  });

  const { mutateAsync: updateNotes } = useMutation({
    mutationFn: ({ id, internalNotes }: { id: string; internalNotes: string }) =>
      api.patch("admin/orders", { json: { id, internalNotes } }).json<{ id: string; internalNotes: string }>(),
    onSuccess: (updated) => {
      queryClient.setQueryData<AccountOrder[]>(queryKey, (current) =>
        current?.map((order) => order.id === updated.id ? { ...order, internalNotes: updated.internalNotes } : order),
      );
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey }),
  });

  /*
   * Identidades estables: estas funciones se usan como dependencias de `useMemo`
   * (p. ej. columnas de TanStack Table). Si cambiaran en cada render, las celdas
   * se desmontarían y volverían a montar continuamente.
   */
  const getOrder = useCallback((id: string) => orders.find((o) => o.id === id), [orders]);
  const updateOrderStatus = useCallback(
    (id: string, status: AccountOrder["status"]) => setOrderStatus({ id, status }),
    [setOrderStatus],
  );
  const updateOrderPayment = useCallback(
    (id: string, payment: AccountPaymentUpdate) => updatePayment({ id, payment }),
    [updatePayment],
  );
  const updateOrderShipment = useCallback(
    (id: string, shipment: AccountShipmentUpdate, notifyCustomer = false) => updateShipment({ id, shipment, notifyCustomer }),
    [updateShipment],
  );
  const updateOrderNotes = useCallback(
    (id: string, internalNotes: string) => updateNotes({ id, internalNotes }),
    [updateNotes],
  );

  return {
    orders,
    isLoading,
    getOrder,
    updateOrderStatus,
    updateOrderPayment,
    updateOrderShipment,
    updateOrderNotes,
  };
}

/* ─── Unified useAccount hook (backwards compatible) ─────────────────────── */

export function useAccount() {
  const profile = useAccountProfile();
  const addressStore = useAccountAddresses();
  const notifStore = useAccountNotifications();
  const prefsStore = useAccountPrefs();
  const ordersStore = useAccountOrders();

  return {
    // Profile
    user: {
      ...profile.user,
      firstName: profile.user.name.trim().split(/\s+/)[0] ?? profile.user.name,
      lastName: profile.user.name.trim().split(/\s+/).slice(1).join(" "),
      fullName: profile.user.name,
      initials: profile.user.name
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((part) => part[0] ?? "")
        .join("")
        .toUpperCase(),
      phone: profile.user.phoneNumber ?? "",
    },
    updateProfile: profile.updateProfile,
    savingProfile: profile.saving,

    // Orders
    orders: ordersStore.orders,
    getOrder: ordersStore.getOrder,
    updateOrderStatus: ordersStore.updateOrderStatus,
    updateOrderPayment: ordersStore.updateOrderPayment,
    updateOrderShipment: ordersStore.updateOrderShipment,
    updateOrderNotes: ordersStore.updateOrderNotes,
    ordersLoading: ordersStore.isLoading,

    // Addresses
    addresses: addressStore.addresses,
    saveAddress: addressStore.saveAddress,
    removeAddress: addressStore.removeAddress,
    setPrincipal: addressStore.setPrincipal,

    // Notifications
    notifications: notifStore.notifications.map((notification) => ({
      ...notification,
      orderId: notification.orderId ?? undefined,
      date: new Date(notification.createdAt).toLocaleDateString("es-PE", {
        day: "numeric",
        month: "short",
        year: "numeric",
      }),
    })),
    unreadCount: notifStore.unreadCount,
    markRead: notifStore.markRead,
    markAllRead: notifStore.markAllRead,

    // Prefs
    prefs: prefsStore.prefs,
    togglePref: prefsStore.togglePref,
  };
}
