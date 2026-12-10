# MFA opcional para clientes

Fecha: 2026-12-10

## Intención

Permitir a cuentas CUSTOMER activar y administrar la verificación en dos pasos desde su perfil, con el mismo TOTP y códigos de respaldo ya disponibles para el personal.

## Alcance

- Añadir acceso a la configuración de MFA en «Seguridad de la cuenta» del perfil del cliente.
- Permitir CUSTOMER en la página existente `/seguridad/dos-pasos`.
- Reutilizar el alta, confirmación TOTP y regeneración de códigos de respaldo existentes.
- Permitir al cliente desactivar MFA con confirmación de contraseña, para que la opción sea reversible.
- Al finalizar, devolver a CUSTOMER a `/mi-cuenta/perfil`; personal sigue regresando a `/panel`.
- No exigir MFA a clientes. Si lo activan, el inicio de sesión existente ya completa el desafío de segundo factor.

## Enfoques considerados

1. Reutilizar `/seguridad/dos-pasos` y su componente `TwoFactorSetup`, adaptando el regreso y los textos según rol. Elegido por usar el mismo flujo probado y minimizar rutas nuevas.
2. Crear un administrador de seguridad nuevo dentro del perfil. Descartado porque duplicaría el manejo de TOTP, respaldo y estados.

## Decisión y límites

El perfil del cliente muestra un enlace a la ruta compartida. La ruta permite CUSTOMER además del personal, consulta el estado MFA actual y da acciones de activación, regeneración y desactivación con contraseña. El panel sigue requiriendo MFA para ADMIN y SUPERADMIN; CUSTOMER nunca queda bloqueado si no activa el segundo factor.
