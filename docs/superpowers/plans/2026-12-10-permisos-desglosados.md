# Desglose de permisos de ADMIN Implementation Plan

> **For agentic workers:** Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Reemplazar los permisos amplios por capacidades de lectura y operación específicas que el servidor aplique para ADMIN.

**Architecture:** Un registro tipado define capacidades, grupos, valores por defecto y textos. La columna de clave existente guarda las capacidades; una migración traduce los módulos antiguos. Páginas, APIs y cargas de archivos usan el mismo guard que compara la sesión activa con la configuración vigente.

**Tech Stack:** Next.js 16.3 App Router, React 19, TypeScript, Drizzle ORM, PostgreSQL, Zod, Tailwind CSS.

**Spec:** `docs/superpowers/specs/2026-12-10-permisos-desglosados-design.md`

## Global Constraints

- Roles CUSTOMER, ADMIN y SUPERADMIN permanecen fijos.
- SUPERADMIN conserva todas las capacidades y las tareas de sistema ya reservadas.
- Cada guard servidor deniega por defecto a quien no tenga permiso.
- La migración conserva los valores antiguos para todas las capacidades descendientes.

## Review Focus

- Datos previos con permisos por defecto o filas ausentes conservan el mismo acceso efectivo tras migrar.
- Una sola capacidad de vista no habilita mutaciones.
- Vistas compartidas expresan OR de capacidades, sin filtrar información fuera de su ámbito.
- Las subidas de imágenes verifican capacidad y rol en servidor, igual que las APIs de datos.
- Cambiar permisos desde otro acceso se refleja en la sesión de ADMIN en la siguiente comprobación y dentro del refresco actual del panel.

---

### Task 1: Registro de capacidades y compatibilidad de almacenamiento

**Files:**
- Modify: `lib/admin-permissions.ts`
- Modify: `lib/admin/server-auth.ts`
- Modify: `app/api/admin/permissions/route.ts`
- Modify: `components/admin/views/system/staffPermissions.ts`
- Create: `drizzle/0049_granular_admin_permissions.sql` y actualización de `drizzle/meta/_journal.json`

**Interfaces:** `AdminPermissionKey`, `ADMIN_PERMISSION_CAPABILITIES`, `AdminAccess = "superadmin" | "staff" | { permission: AdminPermissionKey | readonly AdminPermissionKey[] }`.

- [ ] Registrar claves como `catalog.products.view/create/update/delete`, `catalog.categories.view/create/update/delete`, `orders.view/update/sourcing`, `payments.view/manage/receipts`, `shipping.view/manage`, `analytics.view`, `clients.view/manage`, `suppliers.view/manage`, `leads.view/manage`, `campaigns.view/manage/send`, `newsletter.view/manage`, `site.content.view/manage`, `site.banners.view/manage`, `site.faq.view/manage`, `site.reviews.view/manage`, `finance.view/manage` y `notifications.view/manage` con valores iniciales equivalentes a los defaults actuales; `payments.reconcile` seguirá reservado a SUPERADMIN.
- [ ] Cambiar helpers para resolver permiso específico, listas OR, SUPERADMIN, acceso staff-only y completado seguro con defaults.
- [ ] Cambiar GET/PUT de permisos para exponer/validar la lista nueva y persistirla atómicamente con actor y auditoría existentes.
- [ ] Crear migración SQL transaccional que expanda cada clave antigua a sus capacidades descendientes conservando enabled/updated_at y elimine claves viejas después de copiar.
- [ ] Mantener lectura de todo el mapa completo en cliente y actualización de permisos activos mediante el endpoint actual.

### Task 2: Acceso a páginas y navegación

**Files:**
- Modify: `lib/admin/navigation.ts`
- Modify: `components/admin/AdminPage.tsx`
- Modify: `components/admin/AdminAccessProvider.tsx`
- Modify: `components/admin/useAdminNavigation.ts`
- Modify: `app/panel/**/page.tsx` where route access changes

- [ ] Asignar a cada ruta su permiso de vista específico; `Mi perfil` usa `staff`, personal/auditoría/configuración/roles conservan `superadmin`.
- [ ] El sidebar y el guard de página leen el mismo `AdminAccess` y ocultan/deniegan rutas sin capacidad.
- [ ] Separar Estadísticas, Finanzas, Pedidos, Pagos, Envíos, Catálogo, Clientes, Proveedores, Relaciones y cada sección de CMS según el mapa de diseño.

### Task 3: Guardar APIs administrativas

**Files:**
- Modify: `app/api/admin/catalog/**/route.ts`
- Modify: `app/api/admin/orders/**/route.ts`
- Modify: `app/api/admin/finance/route.ts`
- Modify: `app/api/admin/stats/route.ts`
- Modify: `app/api/admin/clients/**/route.ts`
- Modify: `app/api/admin/suppliers/**/route.ts`
- Modify: `app/api/admin/leads/**/route.ts`
- Modify: `app/api/admin/campaigns/**/route.ts`
- Modify: `app/api/admin/newsletter/route.ts`
- Modify: `app/api/admin/notifications/route.ts`
- Modify: `app/api/admin/site/**/route.ts`
- Modify: `app/api/admin/reviews/route.ts`
- Modify: `app/api/uploadthing/core.ts`

- [ ] Aplicar la menor capacidad necesaria por método HTTP: vista/lectura frente a alta, edición, eliminación, sourcing, pagos, envíos, envío de campaña y gestión.
- [ ] Separar vistas compartidas con `scope` explícito en query/body cuando Pagos, Envíos y Pedidos reutilicen el mismo endpoint; validar ese scope en servidor.
- [ ] Mantener conciliación de tarjeta y acciones de personal/configuración/auditoría solo para SUPERADMIN.
- [ ] No revelar comprobantes privados ni datos de módulos vecinos a una capacidad que no los admite.
- [ ] Reasignar cada endpoint UploadThing a su capacidad de creación o edición apropiada, con regla OR explícita solo si el uploader realmente sirve ambos casos.

### Task 4: Matriz de gestión de permisos

**Files:**
- Modify: `components/admin/views/RolesView.tsx`
- Modify: `components/admin/views/system/PermissionsMatrix.tsx`
- Modify: `components/admin/views/system/useStaffPermissions.ts`
- Modify: `components/admin/views/system/staffPermissions.ts`
- Modify: `components/admin/views/system/RoleInfoCards.tsx`

- [ ] Mostrar grupos funcionales con permisos de lectura y acción separados, descripciones cortas y estado CUSTOMER/SUPERADMIN fijo.
- [ ] Mostrar conteo de capacidades habilitadas y deshabilitadas, aviso de cambios sin guardar y confirmación/resumen al guardar.
- [ ] Deshabilitar toggles al cargar/guardar/error; el error de carga no ofrece defaults editables como si fueran configuración guardada.
- [ ] Mantener responsive, accesible por teclado y legible en tema claro/oscuro.

### Task 5: Verificación final

**Files:** todos los archivos anteriores

- [ ] Ejecutar `pnpm typecheck` y `git diff --check`.
- [ ] Revisar migración y buscar usos remanentes de claves antiguas en ruta, UI, servidor y UploadThing.
- [ ] Revisar diff para confirmar que los cambios previos no relacionados permanecen intactos.
