# Acceso al carrito desde cards del catálogo Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Mostrar un enlace «Ver carrito» en cada card del catálogo cuando el producto o alguna de sus variantes esté añadido.

**Architecture:** Actualizar `CatalogCard` para leer la cantidad del producto simple y reutilizar su suma existente para variantes. Cuando el carrito esté hidratado y la cantidad sea mayor que cero, renderizar un enlace accesible a `/carrito` junto a la acción existente.

**Tech Stack:** Next.js 16 App Router, React, TypeScript, `next/link`, Zustand, Tailwind CSS.

**Spec:** `docs/superpowers/specs/2026-12-10-catalogo-ver-carrito-design.md`

## Global Constraints

- Mantener el control actual de agregar/quitar y la navegación a opciones de variantes.
- Mostrar el enlace solo tras hidratar el carrito y cuando haya unidades del producto.
- Usar `/carrito` y el componente `Link` de `next/link`.

## Review Focus

- Antes de hidratar el estado persistido, no mostrar el enlace prematuramente.
- Quitar del carrito la última unidad debe ocultar el enlace.
- Cualquier variante del producto debe habilitar el enlace.
- Un producto simple debe habilitarlo con su propia cantidad en carrito.
- El enlace debe tener texto y nombre accesible «Ver carrito».

---

### Task 1: Añadir enlace condicional al carrito

**Files:**
- Modify: `components/catalog/CatalogCard.tsx`

**Interfaces:**
- Consume `hasHydrated` y `rawLines` desde `useCartStore`.
- Usa `parseCartLineKey` para sumar cantidades de variantes, patrón ya presente en el componente.
- Produce un `Link` de Next.js a `/carrito` cuando la cantidad aplicable sea mayor que cero.

- [x] **Step 1: Leer la cantidad en carrito del producto simple**

Seleccionar de `useCartStore` el estado `hasHydrated` y la suma de `qty` de líneas donde `parseCartLineKey(line.id).productId === product.id` y `variantId === null`. Mantener la suma `variantsInCart` existente.

- [x] **Step 2: Añadir el enlace condicional**

Junto a la acción actual, renderizar `<Link href="/carrito">Ver carrito</Link>` solo si `hasHydrated` y la cantidad simple o de variantes aplicable es mayor que cero. Mantener intactos los controles existentes para añadir, quitar y ver opciones.

- [x] **Step 3: Revisar el cambio**

Inspeccionar `git diff -- components/catalog/CatalogCard.tsx` y comprobar visualmente el JSX para que el enlace no se renderice antes de hidratar, aparezca con el producto en el carrito y tenga un destino `/carrito`. No ejecutar pruebas automatizadas; no fueron solicitadas.
