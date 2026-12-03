import React from "react";
import {
  Document,
  Page,
  Text,
  View,
  StyleSheet,
  Image,
} from "@react-pdf/renderer";
import type { AccountOrder } from "@/lib/store/account-store";
import { formatPEN } from "@/lib/currency";

const styles = StyleSheet.create({
  page: {
    padding: 32,
    fontFamily: "Helvetica",
    fontSize: 9,
    color: "#17251c",
    backgroundColor: "#ffffff",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 20,
    borderBottomWidth: 1.5,
    borderBottomColor: "#164b2d",
    paddingBottom: 14,
  },
  companyBox: {
    maxWidth: "58%",
  },
  companyTitle: {
    fontSize: 16,
    fontFamily: "Helvetica-Bold",
    color: "#164b2d",
    letterSpacing: 0.5,
  },
  companySubtitle: {
    fontSize: 9,
    color: "#66736a",
    marginTop: 2,
  },
  companyDetails: {
    fontSize: 8,
    color: "#66736a",
    marginTop: 4,
    lineHeight: 1.3,
  },
  receiptBox: {
    width: "38%",
    borderWidth: 1.5,
    borderColor: "#164b2d",
    borderRadius: 4,
    padding: 8,
    textAlign: "center",
    backgroundColor: "#fafbf9",
  },
  receiptRuc: {
    fontSize: 9,
    fontFamily: "Helvetica-Bold",
    color: "#164b2d",
  },
  receiptType: {
    fontSize: 10,
    fontFamily: "Helvetica-Bold",
    color: "#17251c",
    marginVertical: 4,
    textTransform: "uppercase",
  },
  receiptNumber: {
    fontSize: 11,
    fontFamily: "Helvetica-Bold",
    color: "#164b2d",
  },
  infoSection: {
    flexDirection: "row",
    justifyContent: "space-between",
    backgroundColor: "#f7f9f6",
    borderRadius: 4,
    padding: 10,
    marginBottom: 16,
  },
  infoCol: {
    width: "48%",
  },
  infoRow: {
    flexDirection: "row",
    marginBottom: 3,
  },
  infoLabel: {
    width: "35%",
    fontSize: 8,
    fontFamily: "Helvetica-Bold",
    color: "#66736a",
  },
  infoValue: {
    width: "65%",
    fontSize: 8.5,
    color: "#17251c",
  },
  table: {
    width: "100%",
    marginBottom: 16,
  },
  tableHeader: {
    flexDirection: "row",
    backgroundColor: "#164b2d",
    color: "#ffffff",
    paddingVertical: 5,
    paddingHorizontal: 6,
    borderRadius: 3,
    fontFamily: "Helvetica-Bold",
    fontSize: 8,
  },
  tableRow: {
    flexDirection: "row",
    borderBottomWidth: 0.5,
    borderBottomColor: "#e5e8e3",
    paddingVertical: 6,
    paddingHorizontal: 6,
    alignItems: "center",
  },
  colQty: {
    width: "12%",
    textAlign: "center",
  },
  colDesc: {
    width: "56%",
  },
  colPrice: {
    width: "16%",
    textAlign: "right",
  },
  colTotal: {
    width: "16%",
    textAlign: "right",
  },
  bottomSection: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginTop: 8,
  },
  qrLegalBox: {
    width: "56%",
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fafbf9",
    borderWidth: 0.5,
    borderColor: "#e5e8e3",
    borderRadius: 4,
    padding: 8,
  },
  qrImage: {
    width: 65,
    height: 65,
    marginRight: 10,
  },
  legalTextBox: {
    flex: 1,
  },
  legalTextBold: {
    fontSize: 7.5,
    fontFamily: "Helvetica-Bold",
    color: "#164b2d",
    marginBottom: 3,
  },
  legalText: {
    fontSize: 7,
    color: "#66736a",
    lineHeight: 1.3,
  },
  totalsBox: {
    width: "38%",
    borderWidth: 0.5,
    borderColor: "#e5e8e3",
    borderRadius: 4,
    padding: 8,
    backgroundColor: "#ffffff",
  },
  totalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 3,
    fontSize: 8,
    color: "#66736a",
  },
  grandTotalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    borderTopWidth: 1,
    borderTopColor: "#164b2d",
    paddingTop: 5,
    marginTop: 4,
    fontSize: 10,
    fontFamily: "Helvetica-Bold",
    color: "#164b2d",
  },
  footer: {
    position: "absolute",
    bottom: 24,
    left: 32,
    right: 32,
    textAlign: "center",
    borderTopWidth: 0.5,
    borderTopColor: "#e5e8e3",
    paddingTop: 6,
    fontSize: 7,
    color: "#8a968e",
  },
});

export interface OrderInvoiceDocumentProps {
  order: AccountOrder;
  qrDataUrl?: string;
  companyRuc?: string;
}

export function OrderInvoiceDocument({
  order,
  qrDataUrl,
  companyRuc = "20600000000",
}: OrderInvoiceDocumentProps) {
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

  return (
    <Document title={`${docTypeLabel} ${correlativo}`} author="AlpaRed">
      <Page size="A4" style={styles.page}>
        {/* Encabezado */}
        <View style={styles.header}>
          <View style={styles.companyBox}>
            <Text style={styles.companyTitle}>ALPARED</Text>
            {isInternal ? (
              <Text style={styles.companySubtitle}>Comercialización de ovinos y camélidos</Text>
            ) : (
              <>
                <Text style={styles.companySubtitle}>Comercializadora de ovinos y camélidos</Text>
                <Text style={styles.companyDetails}>Carretera Central Km 128, Junín, Perú{"\n"}Correo: contacto@alpared.pe · Tel: +51 964 123 456</Text>
              </>
            )}
          </View>

          <View style={styles.receiptBox}>
            {!isInternal ? <Text style={styles.receiptRuc}>R.U.C. {companyRuc}</Text> : null}
            <Text style={styles.receiptType}>{docTypeLabel}</Text>
            <Text style={styles.receiptNumber}>{correlativo}</Text>
          </View>
        </View>

        {/* Datos del Cliente y Despacho */}
        <View style={styles.infoSection}>
          <View style={styles.infoCol}>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Señor(es):</Text>
              <Text style={styles.infoValue}>{order.buyerName}</Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>
                {order.documentKind === "factura" ? "RUC:" : "DNI:"}
              </Text>
              <Text style={styles.infoValue}>
                {order.documentKind === "factura"
                  ? order.buyerRuc || "-"
                  : order.buyerDni || "-"}
              </Text>
            </View>
            {order.buyerBusinessName ? (
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Razón Social:</Text>
                <Text style={styles.infoValue}>{order.buyerBusinessName}</Text>
              </View>
            ) : null}
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Teléfono:</Text>
              <Text style={styles.infoValue}>{order.buyerPhone}</Text>
            </View>
          </View>

          <View style={styles.infoCol}>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Fecha:</Text>
              <Text style={styles.infoValue}>{order.dateLabel || order.dateISO}</Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Medio de Pago:</Text>
              <Text style={styles.infoValue}>{order.payment.toUpperCase()}</Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Dirección:</Text>
              <Text style={styles.infoValue}>{order.address}</Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Modalidad:</Text>
              <Text style={styles.infoValue}>
                {order.shippingMethod === "recojo"
                  ? "Recojo coordinado"
                  : "Envío Nacional"}
              </Text>
            </View>
          </View>
        </View>

        {/* Tabla de artículos */}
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
              <Text style={styles.colPrice}>
                {formatPEN(item.unitPriceCents / 100)}
              </Text>
              <Text style={styles.colTotal}>
                {formatPEN(item.lineTotalCents / 100)}
              </Text>
            </View>
          ))}
        </View>

        {/* Parte inferior: QR SUNAT y Totales */}
        <View style={styles.bottomSection}>
          <View style={styles.qrLegalBox}>
            {qrDataUrl ? (
              // eslint-disable-next-line jsx-a11y/alt-text -- Image de @react-pdf no admite alt; el PDF no se renderiza en el DOM.
              <Image src={qrDataUrl} style={styles.qrImage} />
            ) : null}
            <View style={styles.legalTextBox}>
              <Text style={styles.legalTextBold}>
                {isInternal
                  ? "Resumen informativo, no es un comprobante de pago electrónico."
                  : isFiscal
                  ? "Representación Impresa SUNAT"
                  : "Trazabilidad de Pedido"}
              </Text>
              <Text style={styles.legalText}>
                {isFiscal
                  ? "Comprobante de pago electrónico emitido según RS SUNAT. Consulte la validez escaneando el código QR con la app SUNAT o en https://sunat.gob.pe."
                  : "Escanee el código QR para validar el estado de preparación y despacho de su pedido en línea."}
              </Text>
            </View>
          </View>

          <View style={styles.totalsBox}>
            <View style={styles.totalRow}>
              <Text>Subtotal:</Text>
              <Text>{formatPEN(order.subtotal)}</Text>
            </View>
            {order.discount ? (
              <View style={styles.totalRow}>
                <Text>Descuento:</Text>
                <Text>-{formatPEN(order.discount)}</Text>
              </View>
            ) : null}
            <View style={styles.totalRow}>
              <Text>Envío:</Text>
              <Text>{order.shipping === 0 ? (isInternal ? "Incluido" : "Gratis") : formatPEN(order.shipping)}</Text>
            </View>
            {order.taxBase !== undefined && order.igv !== undefined ? (
              <>
                <View style={styles.totalRow}>
                  <Text>Base Imponible:</Text>
                  <Text>{formatPEN(order.taxBase)}</Text>
                </View>
                <View style={styles.totalRow}>
                  <Text>{isInternal ? "IGV referencial (18%):" : "IGV (18%):"}</Text>
                  <Text>{formatPEN(order.igv)}</Text>
                </View>
              </>
            ) : null}
            <View style={styles.grandTotalRow}>
              <Text>TOTAL:</Text>
              <Text>{formatPEN(order.total)}</Text>
            </View>
          </View>
        </View>

        {/* Pie de página institucional */}
        <Text style={styles.footer}>
          {isInternal
            ? "AlpaRed · Resumen informativo; tratamiento tributario sujeto a validación."
            : "AlpaRed · Comercializadora de ovinos y camélidos de los Andes. Flete incluido a todo el Perú."}
        </Text>
      </Page>
    </Document>
  );
}
