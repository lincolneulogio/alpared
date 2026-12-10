# Tienda en modo consulta para personal

Fecha: 2026-12-10

## Intención

Cuando `ADMIN` o `SUPERADMIN` navega la tienda, mantener la consulta del catálogo y retirar las acciones exclusivas de compra y cuenta de cliente. Los clientes y compradores sin sesión conservan el flujo actual.

## Enfoques considerados

1. Ocultar solo el ícono del carrito y dejar las acciones de cada tarjeta. Se descarta porque permite iniciar compras/favoritos desde la tienda y crea una interfaz inconsistente.
2. Mantener la tienda en modo consulta para el personal y dejar el panel como lugar de trabajo administrativo. Elegido por el usuario: permite revisar cómo ve el público los productos y evita acciones de compra que no corresponden al rol.
3. Permitir que el superadmin compre como cliente. Se descarta porque el usuario eligió consulta únicamente para el personal.

## Comportamiento acordado

- Detectar `ADMIN` y `SUPERADMIN` mediante la sesión existente; no inferir rol desde el cliente ni alterar permisos del servidor.
- En inicio, listados de catálogo/categorías, favoritos y tarjetas relacionadas, ocultar controles de agregar/quitar del carrito y guardar/quitar favoritos para el personal.
- En la ficha del producto, conservar galería, precio, disponibilidad, especificaciones y reseñas en modo de consulta; ocultar cantidad, compra, aviso de stock, WhatsApp y solicitud de cotización.
- Si el personal abre `/carrito` o `/checkout` directamente, mostrar un mensaje breve de modo consulta con acceso a `/panel`, sin mostrar ni modificar su carrito en pantalla.
- Mantener “Mi cuenta” restringida a `CUSTOMER`, junto con sus pedidos, notificaciones, direcciones y acciones CRUD de perfil/direcciones. Mantener el acceso existente al panel en el menú superior.
- Los visitantes sin sesión conservan su compra como invitados; no se toca el backend de pedidos ni las autorizaciones de APIs.

## Alcance y límites

Ajuste de UI y guardas de presentación en las páginas de la tienda. Sin cambios de base de datos, flujos de negocio, API ni permisos administrativos. Las rutas de catálogo permanecen navegables para el personal.
