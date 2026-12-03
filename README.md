# AlpaRed

AlpaRed es una comercializadora con tienda en línea (e-commerce) de ovinos y alpacas en pie. Compra a una red de proveedores seleccionados (que no tienen cuenta en la tienda; el equipo los registra en el panel) y vende al cliente final con precio con IGV y flete incluido. El margen es la diferencia entre el precio de venta y el costo acordado con el proveedor.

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
- Auditoría persistida en PostgreSQL: las actividades del panel se guardan con el actor obtenido de la sesión y la fecha del servidor; el historial solo es visible para `SUPERADMIN`. El historial legado local/semilla no se migra porque no identifica acciones verificables.
- El panel incluye un registro interno de proveedores en `/panel/proveedores`: no se crean cuentas para los proveedores. Por defecto, solo `SUPERADMIN` tiene acceso; puede habilitar el módulo para `ADMIN` en roles y permisos.
- Cada producto puede tener un proveedor y un precio de compra por defecto. Cada proveedor mantiene además su propia lista de productos con costo y cantidad informada; esa cantidad es informativa y no reserva stock.
- La migración `0027_rename_staff_to_admin` renombra el rol `STAFF` existente a `ADMIN` sin eliminar las cuentas. Aplica las migraciones antes de desplegar el código; las sesiones antiguas pueden requerir cerrar sesión y volver a entrar.
- Los pedidos nuevos requieren una cuenta de cliente y quedan sujetos a confirmación del proveedor y del total. El flete está incluido; se aceptan cantidades de hasta 10 000 por línea.
- Flujo de un pedido bajo pedido: `pendiente` (solicitud) → el equipo confirma con los proveedores desde el detalle del pedido (**Abastecimiento**: el proveedor y el costo se proponen desde el producto y se pueden ajustar por línea; se guarda una copia) → el cliente paga → el equipo registra la compra a cada proveedor → `preparando` → `en-camino` → `entregado`. No se puede enviar sin registrar todas las compras.
- Después de la confirmación, el cliente paga desde su cuenta. Yape y transferencia requieren referencia y revisión administrativa. Los cobros Culqi no se reintentan automáticamente: un resultado incierto bloquea el pedido hasta su conciliación manual con la pasarela. La compra al proveedor se registra después del pago y antes del envío.
- Los pedidos nuevos no consumen inventario propio. La migración `0030_order_sourcing` conserva el comportamiento histórico de los pedidos anteriores. El cálculo de IGV existente se mantiene provisionalmente y debe validarse con un contador antes de operar.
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

`vercel.json` define el build (`pnpm db:migrate && pnpm build`: las migraciones se aplican en cada despliegue a la base del entorno) y la región de las funciones (`cle1`, junto a Neon `us-east-2`). Variables por entorno en Vercel:

- **Production**: `DATABASE_URL` de la rama de producción de Neon y `NEXT_PUBLIC_APP_URL` con el dominio final.
- **Preview**: `DATABASE_URL` de la rama `developer` (nunca la de producción).
- Ambos: `BETTER_AUTH_SECRET`, `RESEND_API_KEY`, `RESEND_FROM_EMAIL`, `UPLOADTHING_TOKEN`, `CULQI_SECRET_KEY`, `NEXT_PUBLIC_CULQI_PUBLIC_KEY`.
- Opcional: `DATABASE_URL_UNPOOLED` (URL directa); si existe, las migraciones la usan.

### Pendientes conocidos

- **Fiscal**: el IGV (18 % incluido en el precio) es provisional y debe validarlo un contador. No hay emisión electrónica ante SUNAT: requiere elegir un proveedor OSE/PSE e integrarlo.
