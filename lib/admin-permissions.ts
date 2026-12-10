/** Capacidades configurables de ADMIN; todas se vuelven a validar en servidor. */
export const ADMIN_PERMISSION_CAPABILITIES = [
  { key: "dashboard.view", group: "General", label: "Ver panel de control", detail: "Indicadores operativos habilitados para el equipo.", defaultStaffAccess: true, legacy: "dashboard" },
  { key: "catalog.products.view", group: "Catálogo", label: "Ver artículos", detail: "Consultar el catálogo y sus fichas.", defaultStaffAccess: true, legacy: "products" },
  { key: "catalog.products.create", group: "Catálogo", label: "Crear artículos", detail: "Registrar artículos nuevos.", defaultStaffAccess: true, legacy: "products" },
  { key: "catalog.products.update", group: "Catálogo", label: "Editar artículos", detail: "Modificar fichas, precios, variantes e imágenes.", defaultStaffAccess: true, legacy: "products" },
  { key: "catalog.products.delete", group: "Catálogo", label: "Eliminar artículos", detail: "Retirar artículos del catálogo.", defaultStaffAccess: true, legacy: "products" },
  { key: "catalog.categories.view", group: "Categorías", label: "Ver categorías", detail: "Consultar las líneas del catálogo.", defaultStaffAccess: true, legacy: "categories" },
  { key: "catalog.categories.create", group: "Categorías", label: "Crear categorías", detail: "Añadir una nueva categoría.", defaultStaffAccess: true, legacy: "categories" },
  { key: "catalog.categories.update", group: "Categorías", label: "Editar categorías", detail: "Cambiar nombres, imágenes y orden.", defaultStaffAccess: true, legacy: "categories" },
  { key: "catalog.categories.delete", group: "Categorías", label: "Eliminar categorías", detail: "Eliminar categorías sin artículos asociados.", defaultStaffAccess: true, legacy: "categories" },
  { key: "orders.view", group: "Pedidos", label: "Ver pedidos", detail: "Consultar pedidos y datos asociados para operar.", defaultStaffAccess: true, legacy: "orders" },
  { key: "orders.update", group: "Pedidos", label: "Actualizar pedidos", detail: "Cambiar estado y notas internas.", defaultStaffAccess: true, legacy: "orders" },
  { key: "orders.sourcing", group: "Pedidos", label: "Gestionar abastecimiento", detail: "Registrar compras y pagos a productores.", defaultStaffAccess: true, legacy: "orders" },
  { key: "payments.view", group: "Pagos", label: "Ver pagos", detail: "Consultar estados, referencias e importes.", defaultStaffAccess: true, legacy: "orders" },
  { key: "payments.update", group: "Pagos", label: "Actualizar pagos", detail: "Confirmar, rechazar o registrar reembolsos.", defaultStaffAccess: true, legacy: "orders" },
  { key: "payments.receipts", group: "Pagos", label: "Ver comprobantes", detail: "Consultar comprobantes privados de pago.", defaultStaffAccess: true, legacy: "orders" },
  { key: "shipping.view", group: "Envíos", label: "Ver envíos", detail: "Consultar destinos, guías y estados de entrega.", defaultStaffAccess: true, legacy: "orders" },
  { key: "shipping.update", group: "Envíos", label: "Actualizar envíos", detail: "Editar seguimiento, entrega y zonas de envío.", defaultStaffAccess: true, legacy: "orders" },
  { key: "analytics.view", group: "Estadísticas", label: "Ver estadísticas", detail: "Consultar informes agregados de ventas.", defaultStaffAccess: true, legacy: "orders" },
  { key: "clients.view", group: "Clientes", label: "Ver clientes", detail: "Consultar perfiles e historial de compra.", defaultStaffAccess: true, legacy: "clients" },
  { key: "clients.update", group: "Clientes", label: "Activar o desactivar clientes", detail: "Controlar el acceso de una cuenta de cliente.", defaultStaffAccess: true, legacy: "clients" },
  { key: "suppliers.view", group: "Proveedores", label: "Ver proveedores", detail: "Consultar productores y estados de cuenta.", defaultStaffAccess: false, legacy: "suppliers" },
  { key: "suppliers.create", group: "Proveedores", label: "Crear proveedores", detail: "Registrar un productor.", defaultStaffAccess: false, legacy: "suppliers" },
  { key: "suppliers.update", group: "Proveedores", label: "Editar proveedores", detail: "Modificar sus datos y estado.", defaultStaffAccess: false, legacy: "suppliers" },
  { key: "suppliers.delete", group: "Proveedores", label: "Eliminar proveedores", detail: "Retirar productores que no tengan artículos asociados.", defaultStaffAccess: false, legacy: "suppliers" },
  { key: "leads.view", group: "Consultas", label: "Ver consultas", detail: "Consultar mensajes recibidos.", defaultStaffAccess: true, legacy: "leads" },
  { key: "leads.update", group: "Consultas", label: "Responder consultas", detail: "Responder y actualizar el estado de mensajes.", defaultStaffAccess: true, legacy: "leads" },
  { key: "campaigns.view", group: "Campañas", label: "Ver campañas", detail: "Consultar campañas y su estado.", defaultStaffAccess: true, legacy: "leads" },
  { key: "campaigns.create", group: "Campañas", label: "Crear campañas", detail: "Preparar una campaña nueva.", defaultStaffAccess: true, legacy: "leads" },
  { key: "campaigns.update", group: "Campañas", label: "Editar campañas", detail: "Modificar campañas antes del envío.", defaultStaffAccess: true, legacy: "leads" },
  { key: "campaigns.delete", group: "Campañas", label: "Eliminar campañas", detail: "Retirar campañas no enviadas.", defaultStaffAccess: true, legacy: "leads" },
  { key: "campaigns.send", group: "Campañas", label: "Enviar campañas", detail: "Enviar correos a suscriptores.", defaultStaffAccess: true, legacy: "leads" },
  { key: "newsletter.view", group: "Newsletter", label: "Ver suscriptores", detail: "Consultar la lista de suscripción.", defaultStaffAccess: true, legacy: "leads" },
  { key: "newsletter.update", group: "Newsletter", label: "Gestionar suscriptores", detail: "Exportar o modificar suscripciones.", defaultStaffAccess: true, legacy: "leads" },
  { key: "site.content.view", group: "Contenido web", label: "Ver contenido", detail: "Consultar textos públicos del sitio.", defaultStaffAccess: true, legacy: "site" },
  { key: "site.content.update", group: "Contenido web", label: "Editar contenido", detail: "Cambiar textos, portada y datos visibles.", defaultStaffAccess: true, legacy: "site" },
  { key: "site.banners.view", group: "Banners", label: "Ver banners", detail: "Consultar portadas y promocionales.", defaultStaffAccess: true, legacy: "site" },
  { key: "site.banners.update", group: "Banners", label: "Gestionar banners", detail: "Crear, editar, ordenar y retirar banners.", defaultStaffAccess: true, legacy: "site" },
  { key: "site.faq.view", group: "Preguntas frecuentes", label: "Ver preguntas frecuentes", detail: "Consultar FAQ y textos legales.", defaultStaffAccess: true, legacy: "site" },
  { key: "site.faq.update", group: "Preguntas frecuentes", label: "Gestionar preguntas frecuentes", detail: "Crear, editar, ordenar y retirar FAQ.", defaultStaffAccess: true, legacy: "site" },
  { key: "site.reviews.view", group: "Valoraciones", label: "Ver valoraciones", detail: "Consultar opiniones de clientes.", defaultStaffAccess: true, legacy: "site" },
  { key: "site.reviews.update", group: "Valoraciones", label: "Moderar y responder", detail: "Ocultar opiniones y publicar respuestas.", defaultStaffAccess: true, legacy: "site" },
  { key: "finance.view", group: "Finanzas", label: "Ver finanzas", detail: "Consultar resultados e informes financieros.", defaultStaffAccess: false, legacy: "finance" },
  { key: "finance.update", group: "Finanzas", label: "Editar parámetros financieros", detail: "Modificar costos, flete, impuesto y descuentos.", defaultStaffAccess: false, legacy: "finance" },
  { key: "notifications.view", group: "Notificaciones", label: "Ver notificaciones", detail: "Consultar avisos del panel.", defaultStaffAccess: true, legacy: "notifications" },
  { key: "notifications.update", group: "Notificaciones", label: "Marcar como leídas", detail: "Cambiar el estado de lectura de los avisos.", defaultStaffAccess: true, legacy: "notifications" },
] as const;

export type AdminPermissionKey = (typeof ADMIN_PERMISSION_CAPABILITIES)[number]["key"];
export type AdminPermissionMap = Partial<Record<AdminPermissionKey, boolean>>;

/** Agrupaciones antiguas mantenidas para las páginas existentes durante la migración. */
export const ADMIN_PERMISSION_MODULES = [
  { key: "dashboard", label: "Dashboard", defaultStaffAccess: true },
  { key: "products", label: "Catálogo", defaultStaffAccess: true },
  { key: "categories", label: "Categorías", defaultStaffAccess: true },
  { key: "orders", label: "Pedidos", defaultStaffAccess: true },
  { key: "finance", label: "Finanzas", defaultStaffAccess: false },
  { key: "clients", label: "Clientes", defaultStaffAccess: true },
  { key: "suppliers", label: "Proveedores", defaultStaffAccess: false },
  { key: "leads", label: "Consultas", defaultStaffAccess: true },
  { key: "site", label: "Sitio web", defaultStaffAccess: true },
  { key: "notifications", label: "Notificaciones", defaultStaffAccess: true },
] as const;
export type AdminPermissionModule = (typeof ADMIN_PERMISSION_MODULES)[number]["key"];
export const ADMIN_PERMISSION_KEYS = ADMIN_PERMISSION_CAPABILITIES.map(({ key }) => key) as [AdminPermissionKey, ...AdminPermissionKey[]];
export const DEFAULT_STAFF_PERMISSION_ACCESS = Object.fromEntries(
  ADMIN_PERMISSION_CAPABILITIES.map(({ key, defaultStaffAccess }) => [key, defaultStaffAccess]),
) as Record<AdminPermissionKey, boolean>;

export const DEFAULT_STAFF_MODULE_ACCESS = Object.fromEntries(
  ADMIN_PERMISSION_MODULES.map(({ key, defaultStaffAccess }) => [key, defaultStaffAccess]),
) as Record<AdminPermissionModule, boolean>;

const CAPABILITIES_BY_LEGACY_MODULE: Record<AdminPermissionModule, AdminPermissionKey[]> =
  Object.fromEntries(ADMIN_PERMISSION_MODULES.map(({ key }) => [
    key,
    ADMIN_PERMISSION_CAPABILITIES.filter((capability) => capability.legacy === key).map(({ key: permission }) => permission),
  ])) as Record<AdminPermissionModule, AdminPermissionKey[]>;

export type AdminRole = "ADMIN" | "SUPERADMIN";
export type ModulePermissionMap = Partial<Record<AdminPermissionModule, boolean>>;
export type AdminAccess =
  | { permission: AdminPermissionKey | readonly AdminPermissionKey[] }
  | { module: AdminPermissionModule | readonly AdminPermissionModule[] }
  | "staff"
  | "superadmin";

export function isAdminRole(role: unknown): role is AdminRole {
  return role === "ADMIN" || role === "SUPERADMIN";
}

export function hasPermission(
  role: string | null | undefined,
  permissions: AdminPermissionMap | null | undefined,
  permission: AdminPermissionKey,
): boolean {
  if (role === "SUPERADMIN") return true;
  return role === "ADMIN" && permissions?.[permission] === true;
}

/** Compatibilidad de navegación: una página de módulo aparece si tiene alguna capacidad del módulo. */
export function hasModuleAccess(
  role: string | null | undefined,
  permissions: ModulePermissionMap | AdminPermissionMap | null | undefined,
  module: AdminPermissionModule | readonly AdminPermissionModule[],
): boolean {
  if (role === "SUPERADMIN") return true;
  if (role !== "ADMIN" || !permissions) return false;
  const modules = typeof module === "string" ? [module] : module;
  const legacyPermissions = permissions as ModulePermissionMap;
  const granularPermissions = permissions as AdminPermissionMap;
  return modules.some((key) => {
    if (legacyPermissions[key] !== undefined) return legacyPermissions[key] === true;
    return CAPABILITIES_BY_LEGACY_MODULE[key].some((permission) => granularPermissions[permission] === true);
  });
}

export function canAccess(
  role: string | null | undefined,
  permissions: ModulePermissionMap | AdminPermissionMap | null | undefined,
  access: AdminAccess,
): boolean {
  if (access === "superadmin") return role === "SUPERADMIN";
  if (access === "staff") return isAdminRole(role);
  if ("permission" in access) {
    if (role === "SUPERADMIN") return true;
    if (role !== "ADMIN" || !permissions) return false;
    const required = typeof access.permission === "string" ? [access.permission] : access.permission;
    return required.some((permission) => (permissions as AdminPermissionMap)[permission] === true);
  }
  return hasModuleAccess(role, permissions, access.module);
}

export function withDefaultPermissionAccess(saved: ReadonlyMap<string, boolean>): Record<AdminPermissionKey, boolean> {
  return Object.fromEntries(ADMIN_PERMISSION_CAPABILITIES.map(({ key, defaultStaffAccess }) => [
    key,
    saved.get(key) ?? defaultStaffAccess,
  ])) as Record<AdminPermissionKey, boolean>;
}

/** Compatibilidad para consumidores antiguos; almacenamiento nuevo usa capacidades. */
export function withDefaultModuleAccess(saved: ReadonlyMap<string, boolean>): Record<AdminPermissionModule, boolean> {
  return Object.fromEntries(ADMIN_PERMISSION_MODULES.map(({ key, defaultStaffAccess }) => [
    key,
    saved.get(key) ?? defaultStaffAccess,
  ])) as Record<AdminPermissionModule, boolean>;
}
