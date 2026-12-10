# Tienda en modo consulta para personal — plan

> Plan para ejecución nativa en esta sesión, según la solicitud explícita del usuario.

**Objetivo:** Personal ADMIN/SUPERADMIN puede revisar la tienda sin ejecutar acciones de compra o cuenta de cliente; clientes e invitados mantienen su flujo actual.

**Arquitectura:** Reusar `useSession()` para distinguir personal; mantener rutas de catálogo públicas y usar un aviso compartido para accesos directos a carrito/checkout. Las APIs, DB y permisos de “Mi cuenta” permanecen intactos.

**Stack:** Next.js 16.3.8 App Router, React Client Components, Tailwind.

**Spec:** `docs/superpowers/specs/2026-12-10-tienda-rol-equipo-design.md`

## Restricciones globales

- Roles leídos desde la sesión Better Auth (`CUSTOMER`, `ADMIN`, `SUPERADMIN`).
- Las compras sin sesión continúan permitidas.
- “Mi cuenta” se conserva solo para `CUSTOMER`; panel conserva su acceso existente para personal.
- Sin cambios en APIs, base de datos, dependencias o lógica comercial.
- No añadir ni ejecutar pruebas en esta tarea; verificar con typecheck, lint focalizado y diff check.

## Enfoque

1. Usar una condición repetida en componentes afectados: concisa, pero fácil de divergir.
2. Crear un hook/contexto global nuevo para tienda: centralizado, pero agrega estado y arquitectura.
3. Reusar `useSession()` y un componente pequeño de aviso compartido para rutas bloqueadas: elegido por ser suficiente y seguir patrones ya instalados.

## Foco de revisión

- Sesión pendiente: las acciones de compra no deben aparecer brevemente al personal.
- Sin sesión: conservar acciones de invitado en catálogo, ficha, carrito y checkout.
- ADMIN y SUPERADMIN: tarjetas y ficha sin compra/favoritos/avisos de stock.
- Acceso directo a carrito/checkout: no revelar el carrito personal al personal; dar acceso claro al panel.
- Cliente: conservar favoritos, reseñas, direcciones, perfil, notificaciones y pedidos.

## Tareas

### Tarea 1: Acciones de tienda por rol

**Archivos:**
- Modificar `components/catalog/CatalogCard.tsx`.
- Modificar `components/home/cards/ProductCard.tsx`.
- Modificar `components/product-detail/PurchasePanel.tsx`.
- Modificar `components/product-detail/AvailabilityInfo.tsx`.
- Modificar `components/product-detail/ProductTabs.tsx`.

**Pasos:**
- [x] Usar `useSession()` en componentes cliente.
- [x] Ocultar controles de favorito y compra a ADMIN/SUPERADMIN; conservar vista de catálogo.
- [x] En ficha, ocultar selector, añadir al carrito, alerta de stock, WhatsApp y solicitud de cotización al personal; conservar información pública y reseñas.
- [x] Dejar el formulario de reseña solo a clientes y mostrar orientación correcta a ADMIN/SUPERADMIN.
- [x] En carga de sesión, no renderizar acciones customer-only hasta resolver el rol.

### Tarea 2: Acceso directo a carrito y checkout

**Archivos:**
- Crear `components/cart/StoreStaffNotice.tsx`.
- Modificar `app/(tienda)/carrito/page.tsx`.
- Modificar `app/(tienda)/checkout/page.tsx`.

**Pasos:**
- [x] Mostrar para el personal un estado de consulta con enlace a `/panel`, sin mostrar datos del carrito ni cargar las vistas cliente.
- [x] Mantener el render actual para clientes e invitados.
- [x] Verificar `pnpm typecheck`, ESLint focalizado y `git diff --check`; no correr pruebas.
