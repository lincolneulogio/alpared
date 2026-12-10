# AlpaRed

AlpaRed (AndesGanadero S.A.C.) es una comercializadora en línea de ovinos y alpacas vivos. Compra bajo pedido a productores ganaderos (que no tienen cuenta en la tienda; el equipo los registra en el panel) y revende al cliente con flete incluido. No tiene inventario propio. El margen es la diferencia entre el precio de venta y el precio del productor, y debe cubrir el flete/SENASA y los costos fijos.

### Modelo operativo (plan de negocios)

1. El cliente envía la solicitud (sin pago). 2. El equipo confirma con el productor disponibilidad y precio, y estima el flete. 3. El cliente paga el **adelanto del 50 %**. 4. AlpaRed paga el **anticipo (50 %) al productor**. 5. Preparación, SENASA y transporte. 6. El cliente paga el **saldo contra entrega**. 7. AlpaRed paga el **saldo al productor** y la operación se cierra. Las reglas están en `lib/orders/payment-plan.ts`, `lib/orders/balance-rules.ts` y `lib/orders/pipeline.ts`.

- Venta exonerada de IGV (animales vivos): `lib/checkout/tax.ts`.
- Descuento mayorista automático (por defecto S/ 8 por animal desde 600 animales), configurable en Finanzas: `lib/checkout/wholesale.ts`. Sustituye a los cupones.
- **Finanzas** (`/panel/finanzas`, módulo `finance`): estado de resultados del mes, punto de equilibrio, caja comprometida con productores y parámetros (costos fijos, flete por animal, tasa de IR estimada). Lógica pura en `lib/finance/`.

## Estructura

- `app/(tienda)`: tienda pública, carrito, checkout y `mi-cuenta`.
- `app/(auth)`: registro, inicio de sesión, verificación, recuperación e invitaciones.
- `app/panel`: backoffice único para `ADMIN` y `SUPERADMIN` (las URL antiguas `/staff` y `/superadmin` redirigen aquí).
- `app/api`: route handlers (`account`, `admin`, `catalog`, `orders`, `payments`).
- `lib/`: lógica por dominio. Las reglas de negocio de pedidos están en `lib/orders/order-rules.ts` y `lib/orders/sourcing-rules.ts`, sin dependencias de infraestructura y con tests.

## Scripts

`pnpm dev`, `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`. El CI ejecuta lint, typecheck, tests y build.

## Backend de autenticación

La autenticación usa Better Auth, Drizzle ORM, PostgreSQL/Neon y un servicio de correo unificado: Resend mediante API HTTPS en producción (Vercel) y Mailtrap (Nodemailer SMTP) en desarrollo local. El esquema de autenticación está en `lib/db/schema/auth.ts`; las validaciones compartidas se derivan con `drizzle-zod`.

### Configuración local

1. Instala las dependencias con `pnpm install`.
2. Copia `.env.example` a `.env.local` y configura `DATABASE_URL`, `BETTER_AUTH_SECRET`, `NEXT_PUBLIC_APP_URL`, las variables de correo (Mailtrap SMTP para desarrollo local o `RESEND_API_KEY` para Resend) y `UPLOADTHING_TOKEN` (token privado de UploadThing). No compartas ni subas `.env.local`.
3. Genera la migración tras modificar el esquema y aplícala a la base configurada:

   ```bash
   pnpm db:generate
   pnpm db:migrate
   ```

4. Inicia la aplicación con `pnpm dev`.

Las migraciones generadas se guardan en `drizzle/`. `pnpm db:push` y `pnpm db:studio` están disponibles para tareas de desarrollo; usa migraciones revisadas en vez de `push` para cambios de producción.

### Flujos incluidos

- Registro de clientes con validación, contraseña de 10–128 caracteres y verificación obligatoria del correo.
- Inicio y cierre de sesión persistidos en Better Auth.
- Solicitud de recuperación y actualización de contraseña mediante enlace de un solo uso.
- Autorización de `/mi-cuenta` y `/panel` con validación de sesión/rol en layouts del servidor. La primera cuenta se promueve a `SUPERADMIN` mediante una reclamación atómica en PostgreSQL; las cuentas siguientes reciben `CUSTOMER`. El rol no se puede elegir en el registro público.
- Verificación y recuperación usan el servicio de correo configurado (Resend en producción y Mailtrap en desarrollo).
- Alta de personal desde `/panel/personal`: invitaciones por correo de un solo uso (48 horas), creación de la cuenta `ADMIN` al aceptar y establecimiento seguro de contraseña. La lista, roles y estado de acceso se guardan en PostgreSQL; al retirar acceso se revocan las sesiones.
- Verificación en dos pasos obligatoria para el personal (complemento `twoFactor` de Better Auth, TOTP + 10 códigos de respaldo). Quien tenga rol `ADMIN` o `SUPERADMIN` y no la haya activado es enviado a `/seguridad/dos-pasos` antes de entrar al panel, y las APIs de `/api/admin` responden 403 hasta entonces. El inicio de sesión pide el código de la app autenticadora (o un código de respaldo) y permite confiar en el dispositivo 7 días; tras 10 fallos seguidos la cuenta se bloquea 15 minutos. Un `SUPERADMIN` puede restablecer la 2FA de un `ADMIN` desde `/panel/personal` (se cierran sus sesiones y se audita). Si un `SUPERADMIN` pierde su teléfono y sus códigos, se restablece en la base: `delete from two_factor where user_id = '…'; update "user" set two_factor_enabled = false where id = '…';`.
- Auditoría persistida en PostgreSQL: las actividades del panel se guardan con el actor obtenido de la sesión y la fecha del servidor; el historial solo es visible para `SUPERADMIN`. El historial legado local/semilla no se migra porque no identifica acciones verificables.
- El panel incluye un registro interno de proveedores en `/panel/proveedores`: no se crean cuentas para los proveedores. Por defecto, solo `SUPERADMIN` tiene acceso; puede habilitar el módulo para `ADMIN` en roles y permisos.
- Cada producto puede tener un proveedor y un precio de compra por defecto. Cada proveedor mantiene además su propia lista de productos con costo y cantidad informada; esa cantidad es informativa y no reserva stock.
- La migración `0027_rename_staff_to_admin` renombra el rol `STAFF` existente a `ADMIN` sin eliminar las cuentas. Aplica las migraciones antes de desplegar el código; las sesiones antiguas pueden requerir cerrar sesión y volver a entrar.
- Los pedidos nuevos requieren una cuenta de cliente y quedan sujetos a confirmación del proveedor y del total. El flete está incluido; se aceptan cantidades de hasta 10 000 por línea.
- Flujo de un pedido bajo pedido: `pendiente` (solicitud) → el equipo confirma con los productores desde el detalle del pedido (el productor y el costo se proponen desde el producto; se estima el flete) → el cliente paga el adelanto del 50 % → el equipo registra el anticipo a cada productor → `preparando` → `en-camino` → se registra el saldo contra entrega → `entregado` → se paga el saldo a cada productor. No se puede enviar sin los anticipos ni entregar sin el saldo cobrado. La migración `0040_two_part_payments` añade estos campos; los pedidos anteriores (`deposit_cents` nulo) siguen como pago al 100 %.
- Después de la confirmación, el cliente paga el adelanto desde su cuenta (Culqi cobra solo el adelanto). Yape y transferencia requieren referencia y revisión administrativa. Los cobros Culqi no se reintentan automáticamente: un resultado incierto bloquea el pedido hasta su conciliación manual con la pasarela. La compra al proveedor se registra después del pago y antes del envío.
- Los pedidos nuevos no consumen inventario propio y los módulos de Inventario y Cupones se retiraron del panel (las tablas se conservan por los pedidos históricos). Todos los artículos se venden bajo pedido.
- El PDF de los pedidos nuevos es solo un resumen interno, no una boleta ni factura electrónica. Los pagos de estos pedidos no asignan numeración fiscal: la emisión real y su integración con SUNAT están pendientes.
- Un `SUPERADMIN` puede conciliar un intento incierto desde el pedido introduciendo el ID del cargo encontrado en CulqiPanel. El servidor verifica importe, moneda, pedido, éxito y ausencia de reembolsos directamente con Culqi. Si no se encuentra un cargo verificable, el pedido permanece bloqueado y debe resolverse con Culqi antes de otro cobro.

No se habilitó OAuth todavía porque no hay credenciales de proveedores configuradas. Las invitaciones requieren el servicio de correo activo.

### Textos de la tienda

Los textos de presentación (inicio, Nosotros, términos, privacidad, anuncio y FAQ) están en `lib/site/presentation-copy.json`, que sirve de valor por defecto. Lo que ya se guardó en la base de datos tiene prioridad; para llevar los textos del archivo a la base: `pnpm db:site-copy` (solo muestra los cambios) y `pnpm db:site-copy --apply` (los escribe; añade `--prod` para usar `.env.production`).

### Base de datos (Neon)

La base de datos es PostgreSQL en Neon, con una rama por entorno: `developer` para desarrollo local (la URL va en `.env.local`) y otra para producción. Usa la URL con pooling (`-pooler`).

- `pnpm db:migrate` aplica las migraciones pendientes de `drizzle/` (cada una en su propia transacción).
- La primera cuenta que se registra en una base vacía queda como `SUPERADMIN`.
- `pnpm db:diagnose` revisa la consistencia de pedidos e inventario.

### Despliegue (Vercel)

`vercel.json` define el build: las migraciones (`pnpm db:migrate`) solo se aplican en los despliegues de producción (`VERCEL_ENV=production`); los Preview solo compilan, así una rama sin revisar nunca migra la base. Para probar migraciones en Preview, apunta su `DATABASE_URL` a una rama de Neon y ejecuta `pnpm db:migrate` a mano. También fija la región de las funciones (`cle1`, junto a Neon `us-east-2`). Variables por entorno en Vercel:

- **Production**: `DATABASE_URL` de la rama de producción de Neon y `NEXT_PUBLIC_APP_URL` con el dominio final.
- **Preview**: `DATABASE_URL` de la rama `developer` (nunca la de producción).
- Ambos: `BETTER_AUTH_SECRET`, `RESEND_API_KEY`, `RESEND_FROM_EMAIL`, `UPLOADTHING_TOKEN`, `CULQI_SECRET_KEY`, `NEXT_PUBLIC_CULQI_PUBLIC_KEY`.
- Opcional: `DATABASE_URL_UNPOOLED` (URL directa); si existe, las migraciones la usan.
- **Production**: `CRON_SECRET` (cadena aleatoria de 16+ caracteres, p. ej. `openssl rand -hex 32`). Sin ella, las tareas programadas responden 401 y no hacen nada.

### Tareas programadas (Vercel Schedules)

Declaradas en `vercel.json` → `schedules`. Vercel las llama con `Authorization: Bearer $CRON_SECRET`; las rutas `/api/jobs/*` rechazan cualquier otra petición. Son idempotentes: repetir una ejecución no duplica correos ni cambios.

| Nombre | Cuándo | Qué hace |
|---|---|---|
| `payment-reminders` | Cada hora | Recuerda el adelanto a las 24 h y 48 h de confirmar la disponibilidad; a las 72 h sin pago cancela la solicitud y avisa al cliente y al equipo. No toca pedidos con pago informado, cobro con tarjeta en curso ni pago en efectivo. |
| `stock-alerts` | Cada hora | Envía los avisos de «Avísame cuando haya» de artículos que volvieron a estar disponibles. |
| `cleanup` | 03:00 (Lima) | Borra sesiones y códigos de verificación vencidos, contadores del rate limit y avisos ya enviados hace más de 30 días. |

Las tareas nuevas empiezan activas en producción e inactivas en Preview. Se ven y se ejecutan a mano en el panel de Vercel → **Schedules**.

### Pendientes conocidos

- **Fiscal**: la venta se registra como exonerada de IGV y el Impuesto a la Renta de Finanzas es una estimación configurable; ambos deben validarse con un contador. No hay emisión electrónica ante SUNAT: requiere elegir un proveedor OSE/PSE e integrarlo.
