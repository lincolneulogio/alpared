"use client";

import React from "react";
import { pdf, type DocumentProps } from "@react-pdf/renderer";
import type { AccountOrder } from "@/lib/store/account-store";
import { buildSunatQrPayload, generateQrDataUrl } from "@/lib/orders/qr";
import { OrderInvoiceDocument } from "./pdf/OrderInvoiceDocument";

/**
 * Descarga el documento PDF del pedido. Los pedidos de abastecimiento solo generan un resumen.
 */
export async function downloadOrderPDF(order: AccountOrder) {
  // 1. Generar código QR (normativa SUNAT o URL de seguimiento)
  const isFiscal = order.sourcingStatus == null && Boolean(order.fiscalSeries && order.fiscalNumber);
  const qrText = isFiscal
    ? buildSunatQrPayload({
        documentKind: order.documentKind,
        fiscalSeries: order.fiscalSeries,
        fiscalNumber: order.fiscalNumber,
        igv: order.igv,
        total: order.total,
        dateISO: order.dateISO,
        buyerDni: order.buyerDni,
        buyerRuc: order.buyerRuc,
      })
    : `${typeof window !== "undefined" ? window.location.origin : "https://alpared.pe"}${
        order.sourcingStatus != null
          ? `/mi-cuenta/pedidos/${encodeURIComponent(order.id)}`
          : `/cuenta/pedidos?numero=${order.number}`
      }`;

  let qrDataUrl = "";
  try {
    qrDataUrl = await generateQrDataUrl(qrText, { width: 140, margin: 1 });
  } catch (err) {
    console.error("Error al generar código QR para el PDF:", err);
  }

  // 2. Renderizar documento con @react-pdf/renderer a Blob
  const documentElement = React.createElement(OrderInvoiceDocument, {
    order,
    qrDataUrl,
    companyRuc: "20600000000",
  });

  const blob = await pdf(documentElement as React.ReactElement<DocumentProps>).toBlob();

  // 3. Descargar el archivo PDF en el navegador
  const fileName = isFiscal
    ? `${order.documentKind === "factura" ? "factura" : "boleta"}-${order.fiscalSeries}-${String(order.fiscalNumber).padStart(8, "0")}.pdf`
    : `pedido-${order.number}.pdf`;

  const downloadUrl = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = downloadUrl;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(downloadUrl);
}
