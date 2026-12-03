import * as React from "react";
import {
  Body,
  Button,
  Container,
  Head,
  Heading,
  Html,
  Link,
  Preview,
  Section,
  Text,
} from "@react-email/components";

import { EmailHeader } from "./EmailHeader";

export interface OrderAdminEmailLine {
  name: string;
  quantity: number;
  lineTotal: string;
  categoryLabel?: string;
}

export interface OrderAdminEmailDetail {
  label: string;
  value: string;
  href?: string;
}

export interface OrderAdminEmailProps {
  number: string;
  date: string;
  paymentLabel: string;
  total: string;
  lines: OrderAdminEmailLine[];
  details: OrderAdminEmailDetail[];
  totals: OrderAdminEmailDetail[];
  igvNote: string;
  panelUrl: string;
}

export function OrderAdminEmail({
  number,
  date,
  paymentLabel,
  total,
  lines,
  details,
  totals,
  igvNote,
  panelUrl,
}: OrderAdminEmailProps) {
  return (
    <Html lang="es">
      <Head />
      <Preview>
        Nuevo pedido {number} por {total}. Pago con {paymentLabel}, pendiente de verificación.
      </Preview>
      <Body style={main}>
        <Container style={container}>
          <EmailHeader />

          {/* Header Info */}
          <Section style={orderMetaSection}>
            <Section style={badgeRow}>
              <Text style={orderCategoryLabel}>NUEVO PEDIDO</Text>
              <Text style={pendingBadge}>Pago pendiente</Text>
            </Section>
            <Heading as="h1" style={orderNumber}>
              {number}
            </Heading>
            <Text style={orderDate}>{date}</Text>
          </Section>

          {/* Total Highlight Banner */}
          <Section style={totalBanner}>
            <Section style={totalBannerInner}>
              <Text style={totalLabel}>TOTAL DEL PEDIDO</Text>
              <Text style={totalValue}>{total}</Text>
            </Section>
            <Text style={paymentBadge}>{paymentLabel}</Text>
          </Section>

          {/* Datos del Pedido */}
          <Section style={sectionWrapper}>
            <Text style={sectionTitle}>DATOS DEL PEDIDO</Text>
            <Section style={detailsCard}>
              {details.map((detail, index) => (
                <Section key={index} style={detailRow}>
                  <Text style={detailLabel}>{detail.label}</Text>
                  <Text style={detailValue}>
                    {detail.href ? (
                      <Link href={detail.href} style={detailLink}>
                        {detail.value}
                      </Link>
                    ) : (
                      detail.value
                    )}
                  </Text>
                </Section>
              ))}
            </Section>
          </Section>

          {/* Lista de artículos */}
          <Section style={sectionWrapper}>
            <Text style={sectionTitle}>PRODUCTOS · {lines.length}</Text>
            <Section style={productsTable}>
              {lines.map((line, index) => (
                <Section key={index} style={productRow}>
                  <Section style={productNameCol}>
                    <Text style={productName}>{line.name}</Text>
                    {line.categoryLabel ? (
                      <Text style={productCategory}>{line.categoryLabel}</Text>
                    ) : null}
                  </Section>
                  <Text style={productQtyCol}>Cant: {line.quantity}</Text>
                  <Text style={productTotalCol}>{line.lineTotal}</Text>
                </Section>
              ))}
            </Section>

            {/* Totales */}
            <Section style={totalsSection}>
              {totals.map((row, index) => (
                <Section key={index} style={totalSummaryRow}>
                  <Text style={totalSummaryLabel}>{row.label}</Text>
                  <Text style={totalSummaryValue}>{row.value}</Text>
                </Section>
              ))}
              <Section style={grandTotalRow}>
                <Text style={grandTotalLabel}>Total</Text>
                <Text style={grandTotalValue}>{total}</Text>
              </Section>
            </Section>
            <Text style={igvNoteText}>{igvNote}</Text>
          </Section>

          {/* Call to action */}
          <Section style={actionSection}>
            <Button style={actionButton} href={panelUrl}>
              Revisar pedido en el panel
            </Button>
            <Text style={fallbackNotice}>
              Si el botón no abre, copia este enlace:
            </Text>
            <Text style={fallbackLinkParagraph}>
              <Link href={panelUrl} style={fallbackLink}>
                {panelUrl}
              </Link>
            </Text>
          </Section>

          {/* Footer */}
          <Section style={footerSection}>
            <Text style={footerNotice}>
              AlpaRed · Aviso interno del equipo. El pago sigue pendiente hasta que lo confirmes en el panel de administración.
            </Text>
          </Section>
        </Container>
      </Body>
    </Html>
  );
}

const main: React.CSSProperties = {
  backgroundColor: "#f3f6f2",
  fontFamily: "Arial, Helvetica, sans-serif",
  color: "#17251c",
  margin: 0,
  padding: "24px 16px",
};

const container: React.CSSProperties = {
  maxWidth: "600px",
  backgroundColor: "#ffffff",
  border: "1px solid #e7ece9",
  borderRadius: "12px",
  overflow: "hidden",
  margin: "0 auto",
};

const orderMetaSection: React.CSSProperties = {
  padding: "24px 24px 8px",
};

const badgeRow: React.CSSProperties = {
  marginBottom: "12px",
};

const orderCategoryLabel: React.CSSProperties = {
  color: "#8a5f06",
  fontSize: "12px",
  fontWeight: "bold",
  letterSpacing: "0.12em",
  margin: 0,
  display: "inline-block",
};

const pendingBadge: React.CSSProperties = {
  display: "inline-block",
  padding: "4px 10px",
  borderRadius: "999px",
  backgroundColor: "#fff6df",
  color: "#8a5f06",
  fontSize: "12px",
  fontWeight: "bold",
  margin: 0,
  float: "right",
};

const orderNumber: React.CSSProperties = {
  margin: "8px 0 0",
  color: "#17251c",
  fontSize: "22px",
  fontWeight: "bold",
};

const orderDate: React.CSSProperties = {
  margin: "6px 0 0",
  color: "#66736a",
  fontSize: "13px",
};

const totalBanner: React.CSSProperties = {
  margin: "12px 24px 0",
  padding: "18px 20px",
  backgroundColor: "#164b2d",
  borderRadius: "14px",
};

const totalBannerInner: React.CSSProperties = {
  display: "inline-block",
  width: "60%",
};

const totalLabel: React.CSSProperties = {
  color: "#d7eadc",
  fontSize: "11px",
  fontWeight: "bold",
  letterSpacing: "0.12em",
  margin: 0,
};

const totalValue: React.CSSProperties = {
  margin: "4px 0 0",
  color: "#ffffff",
  fontSize: "26px",
  fontWeight: "bold",
};

const paymentBadge: React.CSSProperties = {
  display: "inline-block",
  padding: "7px 14px",
  borderRadius: "999px",
  backgroundColor: "#eba61a",
  color: "#3d2e00",
  fontSize: "13px",
  fontWeight: "bold",
  margin: 0,
  float: "right",
};

const sectionWrapper: React.CSSProperties = {
  padding: "24px 24px 0",
};

const sectionTitle: React.CSSProperties = {
  margin: "0 0 10px",
  color: "#164b2d",
  fontSize: "11px",
  fontWeight: "bold",
  letterSpacing: "0.14em",
};

const detailsCard: React.CSSProperties = {
  backgroundColor: "#f7faf8",
  border: "1px solid #e5e8e3",
  borderRadius: "14px",
  padding: "10px 14px",
};

const detailRow: React.CSSProperties = {
  padding: "6px 0",
};

const detailLabel: React.CSSProperties = {
  display: "inline-block",
  width: "36%",
  color: "#66736a",
  fontSize: "13px",
  margin: 0,
};

const detailValue: React.CSSProperties = {
  display: "inline-block",
  width: "64%",
  color: "#17251c",
  fontSize: "13px",
  fontWeight: "bold",
  margin: 0,
};

const detailLink: React.CSSProperties = {
  color: "#164b2d",
  textDecoration: "none",
};

const productsTable: React.CSSProperties = {
  borderTop: "1px solid #e5e8e3",
};

const productRow: React.CSSProperties = {
  borderBottom: "1px solid #e5e8e3",
  padding: "10px 0",
};

const productNameCol: React.CSSProperties = {
  display: "inline-block",
  width: "56%",
};

const productName: React.CSSProperties = {
  color: "#17251c",
  fontSize: "14px",
  fontWeight: "bold",
  margin: 0,
};

const productCategory: React.CSSProperties = {
  color: "#66736a",
  fontSize: "11px",
  margin: "2px 0 0",
};

const productQtyCol: React.CSSProperties = {
  display: "inline-block",
  width: "20%",
  color: "#66736a",
  fontSize: "13px",
  margin: 0,
  textAlign: "center",
};

const productTotalCol: React.CSSProperties = {
  display: "inline-block",
  width: "24%",
  color: "#17251c",
  fontSize: "14px",
  fontWeight: "bold",
  margin: 0,
  textAlign: "right",
};

const totalsSection: React.CSSProperties = {
  marginTop: "12px",
};

const totalSummaryRow: React.CSSProperties = {
  padding: "4px 0",
};

const totalSummaryLabel: React.CSSProperties = {
  display: "inline-block",
  width: "60%",
  color: "#66736a",
  fontSize: "13px",
  margin: 0,
};

const totalSummaryValue: React.CSSProperties = {
  display: "inline-block",
  width: "40%",
  color: "#17251c",
  fontSize: "13px",
  margin: 0,
  textAlign: "right",
};

const grandTotalRow: React.CSSProperties = {
  borderTop: "1px solid #e5e8e3",
  paddingTop: "8px",
  marginTop: "6px",
};

const grandTotalLabel: React.CSSProperties = {
  display: "inline-block",
  width: "60%",
  color: "#17251c",
  fontSize: "15px",
  fontWeight: "bold",
  margin: 0,
};

const grandTotalValue: React.CSSProperties = {
  display: "inline-block",
  width: "40%",
  color: "#164b2d",
  fontSize: "17px",
  fontWeight: "bold",
  margin: 0,
  textAlign: "right",
};

const igvNoteText: React.CSSProperties = {
  margin: "8px 0 0",
  color: "#66736a",
  fontSize: "12px",
};

const actionSection: React.CSSProperties = {
  padding: "26px 24px 12px",
  textAlign: "center",
};

const actionButton: React.CSSProperties = {
  backgroundColor: "#164b2d",
  borderRadius: "10px",
  color: "#ffffff",
  fontSize: "15px",
  fontWeight: "bold",
  textDecoration: "none",
  padding: "14px 26px",
  display: "inline-block",
};

const fallbackNotice: React.CSSProperties = {
  margin: "16px 0 0",
  color: "#66736a",
  fontSize: "12px",
};

const fallbackLinkParagraph: React.CSSProperties = {
  margin: "4px 0 0",
  wordBreak: "break-all",
  fontSize: "12px",
};

const fallbackLink: React.CSSProperties = {
  color: "#164b2d",
};

const footerSection: React.CSSProperties = {
  padding: "18px 24px 24px",
  borderTop: "1px solid #edf0ee",
};

const footerNotice: React.CSSProperties = {
  margin: 0,
  color: "#66736a",
  fontSize: "12px",
  lineHeight: "1.6",
};
