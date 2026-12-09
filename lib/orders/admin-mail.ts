import "server-only";

import { formatPEN } from "@/lib/currency";
import { env } from "@/lib/env";
import {
  createOrderAdminEmailHtml,
  type OrderAdminEmailDetail,
} from "@/lib/email";
import { sendConfiguredAdminAlert } from "@/lib/site/alerts";

function igvNote(igv: number): string {
  return igv > 0 ? `Incluye IGV ${formatPEN(igv)}` : "Operación exonerada de IGV (animales vivos)";
}

const PAYMENT_LABELS = {
  yape: "Yape",
  transferencia: "Transferencia",
  efectivo: "Efectivo",
  tarjeta: "Tarjeta",
} as const;

const SHIPPING_LABELS = {
  nacional: "Envío nacional",
  recojo: "Recojo coordinado",
} as const;

interface NewOrderAlertLine {
  name: string;
  quantity: number;
  lineTotal: number;
  categoryLabel?: string;
}

interface NewOrderAlert {
  id: string;
  number: string;
  date: string;
  buyer: {
    name: string;
    email: string;
    phone: string;
    dni: string;
    documentKind: "boleta" | "factura";
    ruc: string;
    businessName: string;
  };
  shipping: {
    department: string;
    province: string;
    district: string;
    address: string;
    method: "nacional" | "recojo";
  };
  payment: keyof typeof PAYMENT_LABELS;
  paymentReference: string | null;
  lines: NewOrderAlertLine[];
  subtotal: number;
  discount: number;
  shippingCost: number;
  igv: number;
  total: number;
}

function phoneHref(phone: string): string | undefined {
  const digits = phone.replace(/[^\d+]/g, "");
  return digits.length >= 7 ? `tel:${digits}` : undefined;
}

export async function notifyAdminNewOrder(order: NewOrderAlert): Promise<void> {
  const panelUrl = new URL(
    `/panel/pedidos/${encodeURIComponent(order.id)}`,
    env.NEXT_PUBLIC_APP_URL,
  ).toString();
  const paymentLabel = PAYMENT_LABELS[order.payment];
  const shippingLabel = SHIPPING_LABELS[order.shipping.method];
  const destination = [
    order.shipping.address,
    order.shipping.district,
    order.shipping.province,
    order.shipping.department,
  ].join(", ");
  const totalLabel = formatPEN(order.total);
  const documentLabel =
    order.buyer.documentKind === "factura" ? "Factura" : "Boleta";

  const details: OrderAdminEmailDetail[] = [
    { label: "Cliente", value: order.buyer.name },
    {
      label: "Correo",
      value: order.buyer.email,
      href: `mailto:${order.buyer.email}`,
    },
    {
      label: "Teléfono",
      value: order.buyer.phone,
      href: phoneHref(order.buyer.phone),
    },
    { label: "Comprobante", value: documentLabel },
  ];

  if (order.buyer.dni) details.push({ label: "DNI", value: order.buyer.dni });
  if (order.buyer.documentKind === "factura" && order.buyer.ruc) {
    details.push({ label: "RUC", value: order.buyer.ruc });
  }
  if (order.buyer.documentKind === "factura" && order.buyer.businessName) {
    details.push({ label: "Razón social", value: order.buyer.businessName });
  }

  details.push(
    { label: "Entrega", value: shippingLabel },
    { label: "Dirección", value: destination },
    { label: "Pago", value: paymentLabel },
  );

  if (order.paymentReference) {
    details.push({ label: "Referencia", value: order.paymentReference });
  }

  const totals: OrderAdminEmailDetail[] = [
    { label: "Subtotal", value: formatPEN(order.subtotal) },
  ];
  if (order.discount > 0)
    totals.push({
      label: "Descuento",
      value: `− ${formatPEN(order.discount)}`,
    });
  totals.push({
    label: "Envío",
    value: order.shippingCost > 0 ? formatPEN(order.shippingCost) : "Sin costo",
  });

  const textLines = [
    `Nuevo pedido ${order.number}`,
    `Fecha: ${order.date}`,
    ...details.map((detail) => `${detail.label}: ${detail.value}`),
    "Artículos:",
    ...order.lines.map(
      (line) =>
        `- ${line.quantity} × ${line.name} · ${formatPEN(line.lineTotal)}`,
    ),
    ...totals.map((row) => `${row.label}: ${row.value}`),
    `Total: ${totalLabel}`,
    igvNote(order.igv),
    `Revisar pedido: ${panelUrl}`,
  ];

  await sendConfiguredAdminAlert(
    "orders",
    `Nuevo pedido ${order.number}`,
    textLines.join("\n"),
    await createOrderAdminEmailHtml({
      number: order.number,
      date: order.date,
      paymentLabel,
      total: totalLabel,
      lines: order.lines.map((line) => ({
        name: line.name,
        quantity: line.quantity,
        lineTotal: formatPEN(line.lineTotal),
        categoryLabel: line.categoryLabel,
      })),
      details,
      totals,
      igvNote: `${igvNote(order.igv)}. Confirma la disponibilidad con los productores para habilitar el adelanto del 50 %.`,
      panelUrl,
    }),
  );
}
