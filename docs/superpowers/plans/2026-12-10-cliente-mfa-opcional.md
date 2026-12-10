# MFA opcional para clientes Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Permitir que un cliente active, administre y desactive su MFA desde su perfil, sin volverlo obligatorio.

**Architecture:** Reutilizar `/seguridad/dos-pasos` y el complemento `twoFactor` ya instalado. Abrir la ruta a CUSTOMER, adaptar el destino y los textos según rol, y añadir al perfil un enlace a esa configuración. Añadir desactivación para clientes usando `authClient.twoFactor.disable` con contraseña.

**Tech Stack:** Next.js 16 App Router, React, TypeScript, Better Auth twoFactor plugin.

**Spec:** `docs/superpowers/specs/2026-12-10-cliente-mfa-opcional-design.md`

## Global Constraints

- CUSTOMER puede dejar MFA apagado y acceder a la tienda normalmente.
- ADMIN y SUPERADMIN conservan el requisito actual para usar `/panel`.
- Tras activar o desactivar, CUSTOMER vuelve a `/mi-cuenta/perfil`; personal vuelve a `/panel`.
- Desactivar MFA requiere confirmar la contraseña.

## Review Focus

- Cliente sin MFA puede visitar perfil y acceder a configurar MFA.
- Al activar MFA, el flujo de login existente ofrece el desafío y el cliente vuelve a `/mi-cuenta`.
- Desactivar MFA exige contraseña y quita la configuración de segundo factor.
- Personal continúa con los textos, rutas de retorno y requisito de acceso actuales.
- Los códigos de respaldo siguen pudiéndose regenerar con la contraseña.

---

### Task 1: Habilitar MFA opcional desde el perfil del cliente

**Files:**
- Modify: `app/(auth)/seguridad/dos-pasos/page.tsx`
- Modify: `components/auth/TwoFactorSetup.tsx`
- Modify: `app/(tienda)/mi-cuenta/perfil/page.tsx`

**Interfaces:**
- Página server pasa a `TwoFactorSetup` el destino (`/mi-cuenta/perfil` o `/panel`) y si MFA se puede desactivar.
- Componente usa `authClient.twoFactor.disable({ password })` para desactivar MFA del cliente.
- Perfil enlaza a `/seguridad/dos-pasos` usando `next/link`.

- [x] **Step 1: Abrir y adaptar la página compartida**

Aceptar los roles `CUSTOMER`, `ADMIN` y `SUPERADMIN`. Determinar el rol de la sesión, usar destino `/mi-cuenta/perfil` solo para CUSTOMER y `/panel` para el personal; pasar esos datos al formulario. Adaptar el copy para dejar claro que la activación del cliente es opcional.

- [x] **Step 2: Añadir administración reversible en el formulario**

En `TwoFactorSetup`, aceptar `returnTo` y `allowDisable`. Reemplazar los enlaces fijos `/panel` por `returnTo`. Para clientes con MFA activa, permitir desactivar con contraseña vía `authClient.twoFactor.disable`; mostrar error con `twoFactorErrorMessage` y al tener éxito navegar a `returnTo`. Conservar activación TOTP y regeneración de códigos actual.

- [x] **Step 3: Añadir acceso en perfil**

En la sección «Seguridad de la cuenta» añadir `Link` a `/seguridad/dos-pasos`, con texto «Configurar o administrar verificación en dos pasos» e indicar que MFA es opcional para clientes.

- [x] **Step 4: Revisar el cambio**

Inspeccionar el diff en los tres archivos y comprobar rutas por rol, acceso opcional a la tienda, contraseña en desactivación y destinos de retorno. No añadir ni ejecutar pruebas automatizadas porque no fueron solicitadas.
