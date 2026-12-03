import * as React from "react";
import { Column, Img, Row, Section, Text } from "@react-email/components";

/** Logo recortado y optimizado (240×136) para clientes de correo. */
const LOGO_PATH = "/brand/alpared-logo-email.png";

/** Encabezado de marca común a todos los correos de AlpaRed. */
export function EmailHeader() {
  const logoUrl = new URL(LOGO_PATH, process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000").toString();
  return (
    <Section style={header}>
      <Row>
        <Column style={{ width: "92px", verticalAlign: "middle" }}>
          <Img src={logoUrl} width="80" height="45" alt="AlpaRed" style={logo} />
        </Column>
        <Column style={{ verticalAlign: "middle" }}>
          <Text style={brand}>AlpaRed</Text>
          <Text style={tagline}>Ovinos y camélidos de los Andes</Text>
        </Column>
      </Row>
    </Section>
  );
}

const header: React.CSSProperties = {
  backgroundColor: "#0f3b24",
  padding: "18px 28px",
};

const logo: React.CSSProperties = {
  display: "block",
  border: 0,
  outline: "none",
};

const brand: React.CSSProperties = {
  margin: 0,
  color: "#ffffff",
  fontSize: "20px",
  fontWeight: "bold",
  letterSpacing: "0.2px",
  lineHeight: "1.2",
};

const tagline: React.CSSProperties = {
  margin: "3px 0 0",
  color: "#b9d4c2",
  fontSize: "12px",
  lineHeight: "1.4",
};
