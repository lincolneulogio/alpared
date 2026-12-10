import React from "react";
import { Image, Text, View } from "@react-pdf/renderer";
import type { AccountOrder } from "@/lib/store/account-store";
import { formatPEN } from "@/lib/currency";
import { invoiceStyles as styles } from "./invoiceStyles";

/*
 * Las secciones son funciones que devuelven JSX (no componentes) para que el
 * árbol de `OrderInvoiceDocument` siga siendo inspeccionable en los tests.
 */

export interface InvoiceContext {
  order: AccountOrder;
  docTypeLabel: string;
  correlativo: string;
}

function infoRow(label: string, value: React.ReactNode): React.JSX.Element {
  return (
    <View style={styles.infoRow}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{value}</Text>
    </View>
  );
}

function totalRow(label: string, value: string): React.JSX.Element {
  return (
    <View style={styles.totalRow}>
      <Text>{label}</Text>
      <Text>{value}</Text>
    </View>
  );
}

export function invoiceHeader({ docTypeLabel, correlativo }: InvoiceContext): React.JSX.Element {
  return (
    <View style={styles.header}>
      <View style={styles.companyBox}>
        <Text style={styles.companyTitle}>ALPARED</Text>
        <Text style={styles.companySubtitle}>Comercialización de ovinos y camélidos</Text>
      </View>

      <View style={styles.receiptBox}>
        <Text style={styles.receiptType}>{docTypeLabel}</Text>
        <Text style={styles.receiptNumber}>{correlativo}</Text>
      </View>
    </View>
  );
}

export function invoiceCustomerInfo({ order }: InvoiceContext): React.JSX.Element {
  const isInvoice = order.documentKind === "factura";
  return (
    <View style={styles.infoSection}>
      <View style={styles.infoCol}>
        {infoRow("Señor(es):", order.buyerName)}
        {infoRow(isInvoice ? "RUC:" : "DNI:", isInvoice ? order.buyerRuc || "-" : order.buyerDni || "-")}
        {order.buyerBusinessName ? infoRow("Razón Social:", order.buyerBusinessName) : null}
        {infoRow("Teléfono:", order.buyerPhone)}
      </View>

      <View style={styles.infoCol}>
        {infoRow("Fecha:", order.dateLabel || order.dateISO)}
        {infoRow("Medio de Pago:", order.payment.toUpperCase())}
        {infoRow("Dirección:", order.address)}
        {infoRow("Modalidad:", order.shippingMethod === "recojo" ? "Recojo coordinado" : "Envío Nacional")}
      </View>
    </View>
  );
}

export function invoiceItemsTable({ order }: InvoiceContext): React.JSX.Element {
  return (
    <View style={styles.table}>
      <View style={styles.tableHeader}>
        <Text style={styles.colQty}>Cant.</Text>
        <Text style={styles.colDesc}>Descripción</Text>
        <Text style={styles.colPrice}>P. Unit.</Text>
        <Text style={styles.colTotal}>Importe</Text>
      </View>

      {order.lines.map((item, index) => (
        <View key={`${item.productId}-${index}`} style={styles.tableRow}>
          <Text style={styles.colQty}>{item.qty}</Text>
          <Text style={styles.colDesc}>{item.productName}</Text>
          <Text style={styles.colPrice}>{formatPEN(item.unitPriceCents / 100)}</Text>
          <Text style={styles.colTotal}>{formatPEN(item.lineTotalCents / 100)}</Text>
        </View>
      ))}
    </View>
  );
}

export function invoiceBottom(context: InvoiceContext, qrDataUrl?: string): React.JSX.Element {
  const { order } = context;
  return (
    <View style={styles.bottomSection}>
      <View style={styles.qrLegalBox}>
        {qrDataUrl ? (
          // eslint-disable-next-line jsx-a11y/alt-text -- Image de @react-pdf no admite alt; el PDF no se renderiza en el DOM.
          <Image src={qrDataUrl} style={styles.qrImage} />
        ) : null}
        <View style={styles.legalTextBox}>
          <Text style={styles.legalTextBold}>Resumen informativo, no es un comprobante de pago electrónico.</Text>
          <Text style={styles.legalText}>
            Escanee el código QR para validar el estado de preparación y despacho de su pedido en línea.
          </Text>
        </View>
      </View>

      <View style={styles.totalsBox}>
        {totalRow("Subtotal:", formatPEN(order.subtotal))}
        {order.discount ? totalRow("Descuento:", `-${formatPEN(order.discount)}`) : null}
        {totalRow("Envío:", order.shipping === 0 ? "Incluido" : formatPEN(order.shipping))}
        {order.taxBase !== undefined && order.igv === 0 ? totalRow("IGV:", "Exonerado") : null}
        {order.taxBase !== undefined && order.igv !== undefined && order.igv > 0 ? (
          <>
            {totalRow("Base Imponible:", formatPEN(order.taxBase))}
            {totalRow("IGV referencial (18%):", formatPEN(order.igv))}
          </>
        ) : null}
        <View style={styles.grandTotalRow}>
          <Text>TOTAL:</Text>
          <Text>{formatPEN(order.total)}</Text>
        </View>
      </View>
    </View>
  );
}

export function invoiceFooter(): React.JSX.Element {
  return (
    <Text style={styles.footer}>
      AlpaRed · Resumen informativo; tratamiento tributario sujeto a validación.
    </Text>
  );
}
