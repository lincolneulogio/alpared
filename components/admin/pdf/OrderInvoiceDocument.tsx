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
}

/** Resumen informativo del pedido; AlpaRed no emite comprobantes electrónicos desde la plataforma. */
function buildContext(order: AccountOrder): InvoiceContext {
  return { order, docTypeLabel: "Resumen de Pedido", correlativo: `PED-${order.number}` };
}

export function OrderInvoiceDocument({ order, qrDataUrl }: OrderInvoiceDocumentProps): React.JSX.Element {
  const context = buildContext(order);

  return (
    <Document title={`${context.docTypeLabel} ${context.correlativo}`} author="AlpaRed">
      <Page size="A4" style={styles.page}>
        {invoiceHeader(context)}
        {invoiceCustomerInfo(context)}
        {invoiceItemsTable(context)}
        {invoiceBottom(context, qrDataUrl)}
        {invoiceFooter()}
      </Page>
    </Document>
  );
}
