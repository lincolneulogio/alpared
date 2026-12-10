import {
  Bell,
  Calculator,
  ClipboardList,
  CircleUserRound,
  FileQuestion,
  Globe,
  Images,
  LayoutDashboard,
  LineChart,
  MailQuestion,
  Package,
  Settings,
  Shapes,
  ShieldCheck,
  ShoppingBag,
  Star,
  Truck,
  Users,
  Wallet,
  type LucideIcon,
} from "lucide-react";

import type { AdminAccess } from "@/lib/admin-permissions";

/**
 * Registro único del panel: de aquí salen el sidebar, el breadcrumb, la paleta
 * de comandos, los títulos de cada página y el permiso que exige (también en
 * sus subpáginas, p. ej. /catalogo/[id] hereda el acceso de /catalogo).
 */
export const ADMIN_BASE = "/panel";

export interface AdminRoute {
  path: string;
  label: string;
  icon: LucideIcon;
  access: AdminAccess;
  title: string;
  subtitle: string;
}

export interface AdminSection {
  title: string;
  routes: readonly AdminRoute[];
}

export interface ResolvedAdminRoute extends AdminRoute {
  section: string;
}

export const ADMIN_SECTIONS: readonly AdminSection[] = [
  {
    title: "General",
    routes: [
      { path: "", label: "Dashboard", icon: LayoutDashboard, access: { permission: "dashboard.view" }, title: "Panel de control", subtitle: "Estado general de la operación y del negocio." },
      { path: "/perfil", label: "Mi perfil", icon: CircleUserRound, access: "staff", title: "Mi perfil", subtitle: "Actualiza tus datos personales, foto y opciones de seguridad." },
      { path: "/estadisticas", label: "Estadísticas", icon: LineChart, access: { permission: "analytics.view" }, title: "Estadísticas", subtitle: "Ventas, categorías, artículos y métodos de pago." },
      { path: "/finanzas", label: "Finanzas", icon: Calculator, access: { permission: ["finance.view", "finance.update"] }, title: "Finanzas", subtitle: "Resultado del mes, ganancia neta, punto de equilibrio y caja." },
    ],
  },
  {
    title: "Comercial",
    routes: [
      { path: "/catalogo", label: "Catálogo", icon: Package, access: { permission: ["catalog.products.view", "catalog.products.create", "catalog.products.update", "catalog.products.delete"] }, title: "Catálogo", subtitle: "Ejemplares que ofrecen los productores: edición, precios y publicación." },
      { path: "/categorias", label: "Categorías", icon: Shapes, access: { permission: ["catalog.categories.view", "catalog.categories.create", "catalog.categories.update", "catalog.categories.delete"] }, title: "Categorías", subtitle: "Organiza el catálogo por líneas: Ovinos y Camélidos." },
      { path: "/pedidos", label: "Pedidos", icon: ClipboardList, access: { permission: ["orders.view", "orders.update", "orders.sourcing"] }, title: "Pedidos", subtitle: "Confirmación, abastecimiento y seguimiento de cada pedido." },
      { path: "/pagos", label: "Pagos", icon: Wallet, access: { permission: ["payments.view", "payments.update", "payments.receipts"] }, title: "Pagos", subtitle: "Adelantos, comprobantes, reembolsos y saldos contra entrega." },
      { path: "/envios", label: "Envíos", icon: Truck, access: { permission: ["shipping.view", "shipping.update"] }, title: "Envíos y entregas", subtitle: "Zonas, transportistas y seguimiento por pedido." },
    ],
  },
  {
    title: "Relaciones",
    routes: [
      { path: "/clientes", label: "Clientes", icon: ShoppingBag, access: { permission: ["clients.view", "clients.update"] }, title: "Clientes", subtitle: "Perfiles, historial y estado de las cuentas cliente." },
      { path: "/proveedores", label: "Proveedores", icon: Users, access: { permission: ["suppliers.view", "suppliers.create", "suppliers.update", "suppliers.delete"] }, title: "Proveedores", subtitle: "Productores ganaderos que ofrecen sus animales a AlpaRed." },
      { path: "/consultas", label: "Consultas y newsletter", icon: MailQuestion, access: { permission: ["leads.view", "leads.update", "campaigns.view", "campaigns.create", "campaigns.update", "campaigns.delete", "campaigns.send", "newsletter.view", "newsletter.update"] }, title: "Consultas, newsletter y campañas", subtitle: "Responde mensajes y gestiona suscriptores y campañas." },
      { path: "/personal", label: "Personal y usuarios", icon: Users, access: "superadmin", title: "Personal y usuarios", subtitle: "Registro, roles, accesos y actividad del equipo." },
    ],
  },
  {
    title: "Sitio web",
    routes: [
      { path: "/contenido", label: "Contenido web", icon: Globe, access: { permission: ["site.content.view", "site.content.update"] }, title: "Contenido web", subtitle: "Actualiza la información pública sin tocar código." },
      { path: "/banners", label: "Banners e imágenes", icon: Images, access: { permission: ["site.banners.view", "site.banners.update"] }, title: "Banners e imágenes", subtitle: "Portadas y promocionales del sitio." },
      { path: "/faq", label: "Preguntas frecuentes", icon: FileQuestion, access: { permission: ["site.faq.view", "site.faq.update"] }, title: "Preguntas frecuentes", subtitle: "FAQ y textos legales visibles en la web." },
      { path: "/valoraciones", label: "Valoraciones", icon: Star, access: { permission: ["site.reviews.view", "site.reviews.update"] }, title: "Valoraciones", subtitle: "Modera y responde las opiniones de compradores verificados." },
    ],
  },
  {
    title: "Sistema",
    routes: [
      { path: "/notificaciones", label: "Notificaciones", icon: Bell, access: { permission: ["notifications.view", "notifications.update"] }, title: "Notificaciones", subtitle: "Avisos de pedidos y pagos del negocio." },
      { path: "/auditoria", label: "Auditoría", icon: ShieldCheck, access: "superadmin", title: "Auditoría", subtitle: "Quién hizo qué, cuándo y en qué módulo." },
      { path: "/configuracion", label: "Configuración", icon: Settings, access: "superadmin", title: "Configuración", subtitle: "Datos comerciales, pagos, notificaciones y seguridad." },
      { path: "/roles", label: "Roles y permisos", icon: ShieldCheck, access: "superadmin", title: "Roles y permisos", subtitle: "Matriz de accesos de los tres roles." },
    ],
  },
];

export const ADMIN_ROUTES: readonly ResolvedAdminRoute[] = ADMIN_SECTIONS.flatMap((section) =>
  section.routes.map((route) => ({ ...route, section: section.title })),
);

export function adminHref(path: string): string {
  return `${ADMIN_BASE}${path}`;
}

/**
 * Ruta registrada que cubre `pathname` (coincidencia más específica).
 * Devuelve null fuera del panel o en rutas no registradas: deny by default.
 */
export function findAdminRoute(pathname: string): ResolvedAdminRoute | null {
  const relative = pathname === ADMIN_BASE
    ? ""
    : pathname.startsWith(`${ADMIN_BASE}/`) ? pathname.slice(ADMIN_BASE.length) : null;
  if (relative === null) return null;
  let match: ResolvedAdminRoute | null = null;
  for (const route of ADMIN_ROUTES) {
    const covers = route.path === ""
      ? relative === ""
      : relative === route.path || relative.startsWith(`${route.path}/`);
    if (covers && (!match || route.path.length > match.path.length)) match = route;
  }
  return match;
}
