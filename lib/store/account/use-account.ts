"use client";

import { useAccountAddresses } from "./addresses";
import { useAccountNotifications } from "./notifications";
import { useAccountOrders } from "./orders";
import { useAccountPrefs } from "./prefs";
import { useAccountProfile } from "./profile";

function nameParts(name: string) {
  const parts = name.trim().split(/\s+/);
  return {
    firstName: parts[0] ?? name,
    lastName: parts.slice(1).join(" "),
    initials: parts.slice(0, 2).map((part) => part[0] ?? "").join("").toUpperCase(),
  };
}

/** Fachada de compatibilidad que reúne los hooks de la cuenta del cliente. */
export function useAccount() {
  const profile = useAccountProfile();
  const addressStore = useAccountAddresses();
  const notifStore = useAccountNotifications();
  const prefsStore = useAccountPrefs();
  const ordersStore = useAccountOrders();

  return {
    user: {
      ...profile.user,
      ...nameParts(profile.user.name),
      fullName: profile.user.name,
      phone: profile.user.phoneNumber ?? "",
    },
    updateProfile: profile.updateProfile,
    savingProfile: profile.saving,

    orders: ordersStore.orders,
    getOrder: ordersStore.getOrder,
    ordersLoading: ordersStore.isLoading,

    addresses: addressStore.addresses,
    saveAddress: addressStore.saveAddress,
    removeAddress: addressStore.removeAddress,
    setPrincipal: addressStore.setPrincipal,

    notifications: notifStore.notifications.map((notification) => ({
      ...notification,
      orderId: notification.orderId ?? undefined,
      date: new Date(notification.createdAt).toLocaleDateString("es-PE", { day: "numeric", month: "short", year: "numeric" }),
    })),
    unreadCount: notifStore.unreadCount,
    markRead: notifStore.markRead,
    markAllRead: notifStore.markAllRead,

    prefs: prefsStore.prefs,
    togglePref: prefsStore.togglePref,
  };
}
