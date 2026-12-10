# Acceso al carrito desde cards del catálogo

Fecha: 2026-12-10

## Intención

Después de añadir un producto desde su card del catálogo, ofrecer acceso directo a la página del carrito para que el comprador pueda continuar con su compra.

## Alcance

- Mostrar un enlace «Ver carrito» en la card cuando el producto tenga unidades en el carrito.
- Aplicar a productos simples y a productos con variantes cuando haya alguna presentación añadida.
- Mantener el control de agregar/quitar que ya existe en cada card.
- No mostrar el enlace si el producto no está en el carrito.

## Enfoques considerados

1. Cambiar el botón de agregar por «Ver carrito» después de añadir. Se descartó porque quitaría el control actual para agregar o quitar unidades.
2. Mostrar un enlace adicional «Ver carrito» cuando el producto ya esté en el carrito. Elegido porque preserva el comportamiento actual y agrega navegación directa.

## Decisión y límites

Usar el enlace de navegación de Next.js hacia `/carrito`, junto al control de la card. La card ya lee el estado del carrito y puede determinar si el producto simple o sus variantes están añadidos. No se modifica el flujo ni el contenido de la página del carrito.
