"use client";

import React from "react";
import { pdf, type DocumentProps } from "@react-pdf/renderer";
import type { AccountOrder } from "@/lib/store/account-store";
import { generateQrDataUrl } from "@/lib/orders/qr";
import { OrderInvoiceDocument } from "./pdf/OrderInvoiceDocument";

/** Descarga el resumen PDF del pedido, con un QR hacia su seguimiento. */
export async function downloadOrderPDF(order: AccountOrder): Promise<void> {
  const origin = typeof window !== "undefined" ? window.location.origin : "https://alpared.pe";
  const trackingUrl = `${origin}/mi-cuenta/pedidos/${encodeURIComponent(order.id)}`;

  let qrDataUrl = "";
  try {
    qrDataUrl = await generateQrDataUrl(trackingUrl, { width: 140, margin: 1 });
  } catch (err) {
    console.error("Error al generar código QR para el PDF:", err);
  }

  const documentElement = React.createElement(OrderInvoiceDocument, { order, qrDataUrl });
  const blob = await pdf(documentElement as React.ReactElement<DocumentProps>).toBlob();

  const downloadUrl = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = downloadUrl;
  link.download = `pedido-${order.number}.pdf`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(downloadUrl);
}
