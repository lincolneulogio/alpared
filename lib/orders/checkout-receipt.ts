import { formatPEN, solesFromCents } from "@/lib/currency";
import type { OrderInput } from "@/lib/orders/checkout-input";
import type { CreatedOrder } from "@/lib/orders/create-order";

function formatOrderDate(date: Date): string {
  return date.toLocaleString("es-PE", { day: "numeric", month: "long", year: "numeric", hour: "numeric", minute: "2-digit" });
}

/** Respuesta del checkout: lo que la página de confirmación y el carrito necesitan. */
export function checkoutReceipt(order: CreatedOrder, input: OrderInput, accessToken: string) {
  const { totals } = order;
  return {
    id: order.id,
    accessToken,
    number: order.number,
    date: formatOrderDate(order.createdAt),
    lines: order.lines.map(({ product, variant, qty, unitPriceCents, lineTotalCents }) => ({
      id: variant ? `${product.id}::${variant.id}` : product.id,
      qty,
      lineTotal: solesFromCents(lineTotalCents),
      product: {
        id: product.id,
        name: variant ? `${product.name} · ${variant.name}` : product.name,
        description: product.description,
        category: product.category.slug,
        categoryLabel: product.category.name,
        price: formatPEN(solesFromCents(unitPriceCents)),
        priceValue: solesFromCents(unitPriceCents),
        unit: product.unit ?? undefined,
        availability: product.availability,
        availabilityLabel: product.availability === "disponible" ? "Disponible" : "Bajo pedido",
        type: product.type,
        imageSrc: product.imageSrc,
        href: `/catalogo/${product.slug}`,
      },
    })),
    subtotal: solesFromCents(totals.subtotalCents),
    discount: solesFromCents(totals.discountCents),
    shippingCost: solesFromCents(totals.shippingCents),
    taxBase: solesFromCents(totals.taxBaseCents),
    igv: solesFromCents(totals.igvCents),
    total: solesFromCents(totals.totalCents),
    deposit: solesFromCents(totals.depositCents),
    balance: solesFromCents(totals.totalCents - totals.depositCents),
    animals: totals.animals,
    amountCents: totals.totalCents,
    buyer: input.buyer,
    shipping: input.shipping,
    payment: input.payment,
    paymentReference: input.paymentReference || null,
    paymentStatus: "pendiente" as const,
    status: "pendiente" as const,
  };
}

export type CheckoutReceipt = ReturnType<typeof checkoutReceipt>;
