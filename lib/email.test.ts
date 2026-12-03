import * as React from "react";
import { describe, expect, it } from "vitest";
import { render } from "@react-email/render";
import { AuthActionEmail } from "@/components/emails/AuthActionEmail";
import { OrderAdminEmail } from "@/components/emails/OrderAdminEmail";

describe("React Email Templates", () => {
  it("renderiza AuthActionEmail con estructura válida, botón y marca", async () => {
    const html = await render(
      React.createElement(AuthActionEmail, {
        name: "Juan Perez",
        preheader: "Bienvenido a AlpaRed",
        heading: "Verifica tu cuenta",
        message: "Por favor confirma tu correo electrónico.",
        actionLabel: "Activar cuenta",
        url: "https://alpared.pe/verificar?token=xyz123",
        footer: "AlpaRed.",
      })
    );

    expect(html).toContain("AlpaRed");
    expect(html).toContain("Juan Perez");
    expect(html).toContain("Verifica tu cuenta");
    expect(html).toContain("https://alpared.pe/verificar?token=xyz123");
    expect(html).toContain("Activar cuenta");
  });

  it("renderiza OrderAdminEmail con desglose de productos y totales", async () => {
    const html = await render(
      React.createElement(OrderAdminEmail, {
        number: "AR-1001",
        date: "9 de octubre de 2026",
        paymentLabel: "Yape",
        total: "S/ 180.00",
        lines: [
          {
            name: "Vellón de alpaca 1kg",
            quantity: 2,
            lineTotal: "S/ 70.00",
            categoryLabel: "Alpacas",
          },
          {
            name: "Alpaca Huacaya",
            quantity: 1,
            lineTotal: "S/ 110.00",
            categoryLabel: "Hilos",
          },
        ],
        details: [
          { label: "Cliente", value: "Carlos Mendoza" },
          { label: "Teléfono", value: "987654321" },
        ],
        totals: [
          { label: "Subtotal", value: "S/ 180.00" },
          { label: "Envío", value: "Gratis" },
        ],
        igvNote: "Incluye IGV 18%.",
        panelUrl: "https://alpared.pe/admin/pedidos/AR-1001",
      })
    );

    expect(html).toContain("AR-1001");
    expect(html).toContain("Vellón de alpaca 1kg");
    expect(html).toContain("Alpaca Huacaya");
    expect(html).toContain("S/ 180.00");
    expect(html).toContain("Carlos Mendoza");
    expect(html).toContain("https://alpared.pe/admin/pedidos/AR-1001");
  });
});
