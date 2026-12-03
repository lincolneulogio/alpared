import React from "react";
import { renderToBuffer } from "@react-pdf/renderer";
import { describe, expect, it } from "vitest";
import type { AccountOrder } from "@/lib/store/account-store";
import { OrderInvoiceDocument } from "./OrderInvoiceDocument";

const order: AccountOrder = {
  id: "order-1",
  number: "AL-1",
  status: "confirmado",
  dateISO: "2026-01-01",
  dateLabel: "01/01/2026",
  subtotal: 350,
  shipping: 0,
  total: 350,
  taxBase: 296.61,
  igv: 53.39,
  documentKind: "factura",
  fiscalSeries: "F001",
  fiscalNumber: 1,
  shippingMethod: "envio",
  payment: "tarjeta",
  paymentStatus: "confirmado",
  sourcingStatus: "confirmado",
  paymentReference: null,
  paymentRejectReason: null,
  paidAt: null,
  shipmentCarrier: null,
  shipmentTracking: null,
  shipmentStatus: "pendiente",
  buyerName: "Cliente",
  buyerPhone: "999999999",
  address: "Dirección",
  shippingDepartment: "Pasco",
  shippingProvince: "Pasco",
  shippingDistrict: "Huayllay",
  lines: [],
};

function textOf(node: React.ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(textOf).join(" ");
  if (React.isValidElement<{ children?: React.ReactNode }>(node)) return textOf(node.props.children);
  return "";
}

describe("PDF de pedido", () => {
  it("presenta los pedidos de abastecimiento como resumen, sin identidad ni emisión fiscal ficticia", () => {
    const text = textOf(OrderInvoiceDocument({ order }));
    expect(text).toContain("Resumen de Pedido");
    expect(text).toContain("no es un comprobante de pago electrónico");
    expect(text).toContain("IGV referencial");
    expect(text).not.toContain("R.U.C.");
    expect(text).not.toContain("Factura Electrónica");
    expect(text).not.toContain("Representación Impresa SUNAT");
    expect(text).not.toContain("F001");
  });

  it("conserva el formato de pedidos históricos", () => {
    const text = textOf(OrderInvoiceDocument({ order: { ...order, sourcingStatus: null } }));
    expect(text).toContain("Factura Electrónica");
    expect(text).toContain("F001");
  });

  it("genera el PDF del resumen", async () => {
    const pdf = await renderToBuffer(OrderInvoiceDocument({ order }));
    expect(pdf.subarray(0, 5).toString()).toBe("%PDF-");
  });
});
