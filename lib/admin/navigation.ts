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
      { path: "", label: "Dashboard", icon: LayoutDashboard, access: { module: "dashboard" }, title: "Panel de control", subtitle: "Estado general de la operación y del negocio." },
      { path: "/perfil", label: "Mi perfil", icon: CircleUserRound, access: { module: "dashboard" }, title: "Mi perfil", subtitle: "Actualiza tus datos personales, foto y opciones de seguridad." },
      { path: "/estadisticas", label: "Estadísticas", icon: LineChart, access: { module: "orders" }, title: "Estadísticas", subtitle: "Ventas, categorías, artículos y métodos de pago." },
      { path: "/finanzas", label: "Finanzas", icon: Calculator, access: { module: "finance" }, title: "Finanzas", subtitle: "Resultado del mes, ganancia neta, punto de equilibrio y caja." },
    ],
  },
  {
    title: "Comercial",
    routes: [
      { path: "/catalogo", label: "Catálogo", icon: Package, access: { module: "products" }, title: "Catálogo", subtitle: "Ejemplares que ofrecen los productores: edición, precios y publicación." },
      { path: "/categorias", label: "Categorías", icon: Shapes, access: { module: "categories" }, title: "Categorías", subtitle: "Organiza el catálogo por líneas: Ovinos y Camélidos." },
      { path: "/pedidos", label: "Pedidos", icon: ClipboardList, access: { module: "orders" }, title: "Pedidos", subtitle: "Confirmación, adelanto, compra al productor, entrega y cierre de cada pedido." },
      { path: "/pagos", label: "Pagos", icon: Wallet, access: { module: "orders" }, title: "Pagos", subtitle: "Adelantos del 50 % (Yape, transferencia y tarjeta) y saldos contra entrega." },
      { path: "/envios", label: "Envíos", icon: Truck, access: { module: "orders" }, title: "Envíos y entregas", subtitle: "Zonas, transportistas y seguimiento por pedido." },
    ],
  },
  {
    title: "Relaciones",
    routes: [
      { path: "/clientes", label: "Clientes", icon: ShoppingBag, access: { module: "clients" }, title: "Clientes", subtitle: "Perfiles, historial e incidencias de compra." },
      { path: "/proveedores", label: "Proveedores", icon: Users, access: { module: "suppliers" }, title: "Proveedores", subtitle: "Productores ganaderos que ofrecen sus animales a AlpaRed." },
      { path: "/consultas", label: "Consultas y newsletter", icon: MailQuestion, access: { module: "leads" }, title: "Consultas y newsletter", subtitle: "Responde mensajes, administra suscriptores y prepara campañas." },
      { path: "/personal", label: "Personal y usuarios", icon: Users, access: "superadmin", title: "Personal y usuarios", subtitle: "Registro, roles, accesos y actividad del equipo." },
    ],
  },
  {
    title: "Sitio web",
    routes: [
      { path: "/contenido", label: "Contenido web", icon: Globe, access: { module: "site" }, title: "Contenido web", subtitle: "Actualiza la información pública sin tocar código." },
      { path: "/banners", label: "Banners e imágenes", icon: Images, access: { module: "site" }, title: "Banners e imágenes", subtitle: "Portadas y promocionales del sitio." },
      { path: "/faq", label: "Preguntas frecuentes", icon: FileQuestion, access: { module: "site" }, title: "Preguntas frecuentes", subtitle: "FAQ y textos legales visibles en la web." },
      { path: "/valoraciones", label: "Valoraciones", icon: Star, access: { module: "site" }, title: "Valoraciones", subtitle: "Modera y responde las opiniones de compradores verificados." },
    ],
  },
  {
    title: "Sistema",
    routes: [
      { path: "/notificaciones", label: "Notificaciones", icon: Bell, access: { module: "notifications" }, title: "Notificaciones", subtitle: "Avisos de pedidos y pagos del negocio." },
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
