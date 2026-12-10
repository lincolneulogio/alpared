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

export interface AuthActionEmailProps {
  name: string;
  preheader: string;
  heading: string;
  message: string;
  actionLabel: string;
  url: string;
  footer: string;
}

export function AuthActionEmail({
  name,
  preheader,
  heading,
  message,
  actionLabel,
  url,
  footer,
}: AuthActionEmailProps) {
  return (
    <Html lang="es">
      <Head />
      <Preview>{preheader}</Preview>
      <Body style={main}>
        <Container style={container}>
          <EmailHeader />

          {/* Body Content */}
          <Section style={contentSection}>
            <Text style={greeting}>{name ? `Hola ${name},` : "Hola,"}</Text>
            <Heading as="h1" style={title}>
              {heading}
            </Heading>
            <Text style={paragraph}>{message}</Text>

            <Section style={buttonContainer}>
              <Button style={button} href={url}>
                {actionLabel}
              </Button>
            </Section>

            <Text style={subtleText}>
              Si el botón no funciona, copia y pega este enlace en tu navegador:
            </Text>
            <Text style={linkParagraph}>
              <Link href={url} style={link}>
                {url}
              </Link>
            </Text>
          </Section>

          {/* Footer Note */}
          <Section style={footerSection}>
            <Text style={footerText}>{footer}</Text>
          </Section>
        </Container>

        <Text style={brandFooter}>
          Este mensaje fue enviado por AlpaRed · Perú.
        </Text>
      </Body>
    </Html>
  );
}

const main: React.CSSProperties = {
  backgroundColor: "#f3f5f4",
  fontFamily: "Arial, Helvetica, sans-serif",
  color: "#24332d",
  margin: 0,
  padding: "36px 16px",
};

const container: React.CSSProperties = {
  maxWidth: "600px",
  backgroundColor: "#ffffff",
  border: "1px solid #e7ece9",
  borderRadius: "12px",
  overflow: "hidden",
  margin: "0 auto",
};

const contentSection: React.CSSProperties = {
  padding: "36px 36px 24px",
};

const greeting: React.CSSProperties = {
  margin: "0 0 12px",
  color: "#66756e",
  fontSize: "14px",
};

const title: React.CSSProperties = {
  margin: "0 0 16px",
  color: "#064b38",
  fontSize: "24px",
  lineHeight: "1.25",
  fontWeight: "bold",
};

const paragraph: React.CSSProperties = {
  margin: 0,
  color: "#47574f",
  fontSize: "15px",
  lineHeight: "1.65",
};

const buttonContainer: React.CSSProperties = {
  margin: "28px 0 22px",
  textAlign: "center",
};

const button: React.CSSProperties = {
  backgroundColor: "#064b38",
  borderRadius: "8px",
  color: "#ffffff",
  fontSize: "15px",
  fontWeight: "bold",
  textDecoration: "none",
  padding: "14px 28px",
  display: "inline-block",
};

const subtleText: React.CSSProperties = {
  margin: "0 0 8px",
  color: "#66756e",
  fontSize: "13px",
  lineHeight: "1.6",
};

const linkParagraph: React.CSSProperties = {
  margin: 0,
  wordBreak: "break-all",
  fontSize: "12px",
  lineHeight: "1.6",
};

const link: React.CSSProperties = {
  color: "#087653",
  textDecoration: "underline",
};

const footerSection: React.CSSProperties = {
  padding: "20px 36px 26px",
  borderTop: "1px solid #edf0ee",
};

const footerText: React.CSSProperties = {
  margin: 0,
  color: "#66756e",
  fontSize: "13px",
  lineHeight: "1.6",
};

const brandFooter: React.CSSProperties = {
  margin: "18px 0 0",
  color: "#8a9690",
  fontSize: "12px",
  textAlign: "center",
};
