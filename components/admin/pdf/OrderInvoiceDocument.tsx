import React from "react";
import { Document, Page } from "@react-pdf/renderer";
import type { AccountOrder } from "@/lib/store/account-store";
import {
  invoiceBottom,
  invoiceCustomerInfo,
  invoiceFooter,
  invoiceHeader,
  invoiceItemsTable,
  type InvoiceContext,
} from "./InvoiceSections";
import { invoiceStyles as styles } from "./invoiceStyles";

export interface OrderInvoiceDocumentProps {
  order: AccountOrder;
  qrDataUrl?: string;
  companyRuc?: string;
}

function buildContext(order: AccountOrder): InvoiceContext {
  const isInternal = order.sourcingStatus != null;
  const isFiscal = !isInternal && Boolean(order.fiscalSeries && order.fiscalNumber);
  const docTypeLabel = isFiscal
    ? order.documentKind === "factura"
      ? "Factura Electrónica"
      : "Boleta de Venta Electrónica"
    : isInternal ? "Resumen de Pedido" : "Comprobante de Pedido";

  const correlativo = isFiscal
    ? `${order.fiscalSeries}-${String(order.fiscalNumber).padStart(8, "0")}`
    : `PED-${order.number}`;

  return { order, isInternal, isFiscal, docTypeLabel, correlativo };
}

export function OrderInvoiceDocument({
  order,
  qrDataUrl,
  companyRuc = "20600000000",
}: OrderInvoiceDocumentProps): React.JSX.Element {
  const context = buildContext(order);

  return (
    <Document title={`${context.docTypeLabel} ${context.correlativo}`} author="AlpaRed">
      <Page size="A4" style={styles.page}>
        {invoiceHeader(context, companyRuc)}
        {invoiceCustomerInfo(context)}
        {invoiceItemsTable(context)}
        {invoiceBottom(context, qrDataUrl)}
        {invoiceFooter(context)}
      </Page>
    </Document>
  );
}
