export const ADMIN_PERMISSION_MODULES = [
  { key: "dashboard", label: "Dashboard", defaultStaffAccess: true },

  { key: "products", label: "Catálogo", defaultStaffAccess: true },
  { key: "categories", label: "Categorías", defaultStaffAccess: true },
  { key: "inventory", label: "Inventario", defaultStaffAccess: true },
  { key: "orders", label: "Pedidos, pagos, envíos y estadísticas", defaultStaffAccess: true },
  { key: "clients", label: "Clientes", defaultStaffAccess: true },
  { key: "suppliers", label: "Proveedores", defaultStaffAccess: false },
  { key: "leads", label: "Consultas, newsletter y campañas", defaultStaffAccess: true },
  { key: "site", label: "Contenido, banners, preguntas frecuentes y valoraciones", defaultStaffAccess: true },
  { key: "notifications", label: "Notificaciones", defaultStaffAccess: true },
] as const;

export type AdminPermissionModule = (typeof ADMIN_PERMISSION_MODULES)[number]["key"];

export const ADMIN_PERMISSION_KEYS = ADMIN_PERMISSION_MODULES.map(({ key }) => key) as [
  AdminPermissionModule,
  ...AdminPermissionModule[],
];

export const DEFAULT_STAFF_MODULE_ACCESS = Object.fromEntries(
  ADMIN_PERMISSION_MODULES.map(({ key, defaultStaffAccess }) => [key, defaultStaffAccess]),
) as Record<AdminPermissionModule, boolean>;

export const ADMIN_MENU_PERMISSION_BY_PATH: Record<string, AdminPermissionModule> = {
  "": "dashboard",
  "/estadisticas": "orders",
  "/catalogo": "products",
  "/categorias": "categories",
  "/inventario": "inventory",
  "/pedidos": "orders",
  "/cupones": "orders",
  "/pagos": "orders",
  "/envios": "orders",
  "/clientes": "clients",
  "/proveedores": "suppliers",
  "/consultas": "leads",
  "/contenido": "site",
  "/banners": "site",
  "/faq": "site",
  "/valoraciones": "site",
  "/notificaciones": "notifications",
};
