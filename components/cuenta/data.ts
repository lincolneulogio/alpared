import {
  Bell,
  Heart,
  Home,
  LogOut,
  MapPin,
  Package,
  User,
  type LucideIcon,
} from "lucide-react";

/* ─── Menú lateral ───────────────────────────────────────────── */
export interface AccountMenuItem {
  label: string;
  href: string;
  icon: LucideIcon;
  badge?: "notifications";
}

export const ACCOUNT_MENU: AccountMenuItem[] = [
  { label: "Inicio", href: "/mi-cuenta", icon: Home },
  { label: "Mis pedidos", href: "/mi-cuenta/pedidos", icon: Package },
  { label: "Direcciones", href: "/mi-cuenta/direcciones", icon: MapPin },
  { label: "Mis datos", href: "/mi-cuenta/perfil", icon: User },
  { label: "Mis favoritos", href: "/mi-cuenta/favoritos", icon: Heart },
  { label: "Notificaciones", href: "/mi-cuenta/notificaciones", icon: Bell, badge: "notifications" },
  { label: "Cerrar sesión", href: "/login", icon: LogOut },
];

/* ─── Estados de pedido ──────────────────────────────────────── */
export type OrderStatus = "pendiente" | "confirmado" | "preparando" | "en-camino" | "entregado" | "cancelado";

export const ORDER_STATUS_META: Record<OrderStatus, { label: string; dot: string; pill: string }> = {
  pendiente: { label: "Pago pendiente", dot: "bg-amber-500", pill: "bg-amber-500/10 text-amber-800 dark:bg-amber-400/10 dark:text-amber-200" },
  confirmado: { label: "Confirmado", dot: "bg-[#1a7f4b]", pill: "bg-[#1a7f4b]/10 text-[#1a7f4b] dark:text-[#78c895]" },
  preparando: { label: "Preparando", dot: "bg-amber-500", pill: "bg-amber-500/10 text-amber-700 dark:text-amber-300" },
  "en-camino": { label: "En camino", dot: "bg-blue-600", pill: "bg-blue-600/10 text-blue-700 dark:text-blue-300" },
  entregado: { label: "Entregado", dot: "bg-[#1a7f4b]", pill: "bg-[#1a7f4b]/10 text-[#1a7f4b] dark:text-[#78c895]" },
  cancelado: { label: "Cancelado", dot: "bg-zinc-500", pill: "bg-zinc-100 text-zinc-600 dark:bg-zinc-500/15 dark:text-zinc-300" },
};

/* ─── Notificaciones ─────────────────────────────────────────── */
export type NotificationType = "pedidos" | "promociones" | "novedades" | "fundo" | "sistema";

export interface NotificationItem {
  id: string;
  type: NotificationType;
  title: string;
  text: string;
  date: string;
  unread: boolean;
  href?: string | null;
  orderId?: string;
}

export const NOTIFICATION_TABS: { id: NotificationType | "todas"; label: string }[] = [
  { id: "todas", label: "Todas" },
  { id: "pedidos", label: "Pedidos" },
  { id: "promociones", label: "Promociones" },
  { id: "novedades", label: "Novedades" },
  { id: "fundo", label: "Noticias de AlpaRed" },
  { id: "sistema", label: "Sistema" },
];

export interface NotificationPref {
  id: string;
  title: string;
  text: string;
}

export const NOTIFICATION_PREFS: NotificationPref[] = [
  { id: "estado", title: "Estado de pedidos", text: "Recibe actualizaciones sobre tus compras." },
  { id: "promos", title: "Promociones y ofertas", text: "Novedades y descuentos especiales." },
  { id: "nuevos", title: "Novedades del catálogo", text: "Nuevos ejemplares y productos recomendados." },
  { id: "fundo", title: "Noticias de AlpaRed", text: "Novedades y contenido de AlpaRed." },
];
