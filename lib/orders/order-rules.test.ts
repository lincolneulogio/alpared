import { describe, expect, it } from "vitest";

import {
  OrderOperationError,
  assertLogisticsEditable,
  planCustomerCancel,
  planPaymentChange,
  planShipmentChange,
  planStatusChange,
  type OrderSnapshot,
} from "./order-rules";

const sourcingOrder: OrderSnapshot = {
  status: "pendiente",
  paymentStatus: "pendiente",
  sourcingStatus: "confirmado",
  cardAttemptStatus: null,
  paymentMethod: "yape",
  paymentReference: null,
  depositCents: 2_850_000,
  balanceStatus: "pendiente",
};
const legacyOrder: OrderSnapshot = { ...sourcingOrder, sourcingStatus: null };

const deliveredOrder: OrderSnapshot = { ...sourcingOrder, status: "entregado", paymentStatus: "confirmado", balanceStatus: "confirmado" };

describe("planStatusChange", () => {
  it("bloquea cualquier cambio con un cobro de tarjeta en conciliación", () => {
    expect(() => planStatusChange({ ...sourcingOrder, cardAttemptStatus: "revision" }, "cancelado")).toThrow(OrderOperationError);
  });

  it("exige el pago antes de avanzar la preparación", () => {
    expect(() => planStatusChange(sourcingOrder, "preparando")).toThrow("Confirma el pago");
  });

  it("exige las compras al productor antes de enviar un pedido bajo pedido", () => {
    const plan = planStatusChange({ ...sourcingOrder, status: "preparando", paymentStatus: "confirmado" }, "en-camino");
    expect(plan.requireSupplierPurchases).toBe(true);
    expect(plan.inventory).toBe("none");
  });

  it("cancela una solicitud sin pagar y no la deja reabrir", () => {
    expect(planStatusChange(sourcingOrder, "cancelado").inventory).toBe("none");
    expect(() => planStatusChange({ ...sourcingOrder, status: "cancelado" }, "pendiente")).toThrow("no se puede reabrir");
  });

  it("no cancela pedidos bajo pedido ya pagados", () => {
    expect(() => planStatusChange({ ...sourcingOrder, paymentStatus: "confirmado" }, "cancelado")).toThrow("reembolso");
  });

  it("mueve inventario propio solo en pedidos legados", () => {
    expect(planStatusChange({ ...legacyOrder, paymentStatus: "confirmado" }, "preparando").inventory).toBe("commit");
    expect(planStatusChange(legacyOrder, "cancelado")).toMatchObject({ inventory: "release" });
  });

  it("no entrega un pedido con pago en dos partes sin cobrar el saldo", () => {
    const inRoute = { ...sourcingOrder, status: "en-camino" as const, paymentStatus: "confirmado" as const };
    expect(() => planStatusChange(inRoute, "entregado")).toThrow("saldo contra entrega");
    expect(planStatusChange({ ...inRoute, balanceStatus: "confirmado" }, "entregado").requireSupplierPurchases).toBe(true);
    expect(() => planStatusChange({ ...inRoute, depositCents: null }, "entregado")).not.toThrow();
  });

  it("un pedido entregado no retrocede ni se cancela", () => {
    for (const next of ["confirmado", "preparando", "en-camino", "pendiente", "cancelado"] as const) {
      expect(() => planStatusChange(deliveredOrder, next)).toThrow("entregado no se puede");
    }
    expect(() => planStatusChange({ ...deliveredOrder, sourcingStatus: null }, "cancelado")).toThrow("entregado no se puede");
  });
});

describe("planPaymentChange", () => {
  it("no confirma el pago sin disponibilidad confirmada ni referencia", () => {
    expect(() => planPaymentChange({ ...sourcingOrder, sourcingStatus: "pendiente" }, { status: "confirmado", reference: "OP-1" }))
      .toThrow("disponibilidad");
    expect(() => planPaymentChange(sourcingOrder, { status: "confirmado" })).toThrow("referencia");
  });

  it("los pagos con tarjeta solo se confirman vía pasarela", () => {
    expect(() => planPaymentChange({ ...sourcingOrder, paymentMethod: "tarjeta" }, { status: "confirmado", reference: "x" }))
      .toThrow("pasarela");
  });

  it("confirma el adelanto y pasa el pedido a confirmado sin tocar inventario ni emitir comprobante", () => {
    expect(planPaymentChange(sourcingOrder, { status: "confirmado", reference: "OP-1" })).toEqual({
      changes: true,
      nextStatus: "confirmado",
      inventory: "none",
      releaseReason: "",
      issueFiscalDocument: false,
    });
  });

  it("en pedidos legados descuenta stock y emite comprobante", () => {
    expect(planPaymentChange(legacyOrder, { status: "confirmado" })).toMatchObject({ inventory: "commit", issueFiscalDocument: true });
  });

  it("un pago rechazado cancela la solicitud", () => {
    expect(planPaymentChange(sourcingOrder, { status: "rechazado", rejectReason: "Monto incorrecto" }))
      .toMatchObject({ nextStatus: "cancelado", inventory: "none" });
  });

  it("solo reembolsa pagos confirmados", () => {
    expect(() => planPaymentChange(sourcingOrder, { status: "reembolso" })).toThrow("reembolsar");
  });

  it("exige el motivo del reembolso", () => {
    expect(() => planPaymentChange(deliveredOrder, { status: "reembolso" })).toThrow("motivo del reembolso");
    expect(() => planPaymentChange(deliveredOrder, { status: "reembolso", refundReason: "  " })).toThrow("motivo del reembolso");
  });

  it("actualizar solo la referencia no cambia el estado", () => {
    expect(planPaymentChange(sourcingOrder, { reference: "OP-9" })).toMatchObject({ changes: false, nextStatus: "pendiente" });
  });

  it("no revierte el pago de un pedido entregado o en preparación", () => {
    expect(() => planPaymentChange(deliveredOrder, { status: "pendiente" })).toThrow("entregado no se puede revertir");
    expect(() => planPaymentChange(deliveredOrder, { status: "rechazado" })).toThrow("entregado no se puede revertir");
    expect(() => planPaymentChange({ ...deliveredOrder, status: "preparando" }, { status: "pendiente" })).toThrow("Regresa el pedido");
  });

  it("reembolsar un pedido entregado no devuelve unidades al inventario", () => {
    expect(planPaymentChange({ ...deliveredOrder, sourcingStatus: null }, { status: "reembolso", refundReason: "Producto dañado" }))
      .toMatchObject({ inventory: "none", nextStatus: "entregado" });
  });

  it("no sobrescribe la referencia de un pago confirmado", () => {
    const paid = { ...sourcingOrder, status: "confirmado" as const, paymentStatus: "confirmado" as const, paymentReference: "OP-1" };
    expect(() => planPaymentChange(paid, { reference: "OP-2" })).toThrow("referencia de un pago confirmado");
    expect(() => planPaymentChange(paid, { status: "confirmado", reference: "OP-2" })).toThrow("referencia de un pago confirmado");
    expect(planPaymentChange(paid, { reference: "OP-1" })).toMatchObject({ changes: false });
    expect(planPaymentChange(paid, { status: "pendiente", reference: "" })).toMatchObject({ nextStatus: "pendiente" });
  });
});

describe("planShipmentChange", () => {
  it("no registra el envío de una solicitud sin pagar", () => {
    expect(() => planShipmentChange(sourcingOrder, { status: "en-ruta" })).toThrow("Confirma el pago");
  });

  it("exige las compras al productor para enviar", () => {
    expect(planShipmentChange({ ...sourcingOrder, paymentStatus: "confirmado", status: "preparando" }, { status: "en-ruta" }))
      .toEqual({ requireSupplierPurchases: true });
    expect(planShipmentChange(sourcingOrder, { status: "preparando" })).toEqual({ requireSupplierPurchases: false });
  });

  it("no marca entregado el envío sin el saldo cobrado", () => {
    const paid = { ...sourcingOrder, paymentStatus: "confirmado" as const, status: "en-camino" as const };
    expect(() => planShipmentChange(paid, { status: "entregado" })).toThrow("saldo contra entrega");
    expect(planShipmentChange({ ...paid, balanceStatus: "confirmado" }, { status: "entregado" })).toEqual({ requireSupplierPurchases: true });
  });

  it("un pedido entregado solo admite una incidencia de postventa", () => {
    expect(() => planShipmentChange(deliveredOrder, { status: "pendiente" })).toThrow("incidencia de postventa");
    expect(() => planShipmentChange(deliveredOrder, { status: "en-ruta" })).toThrow("incidencia de postventa");
    expect(planShipmentChange(deliveredOrder, { status: "incidencia" })).toEqual({ requireSupplierPurchases: false });
    expect(planShipmentChange(deliveredOrder, { status: "entregado" })).toEqual({ requireSupplierPurchases: false });
  });

  it("no edita transportista ni guía de un pedido entregado", () => {
    const delivered = { ...deliveredOrder, shipmentCarrier: "Olva", shipmentTracking: "G-1" };
    expect(() => planShipmentChange(delivered, { status: "incidencia", carrier: "Shalom", tracking: "G-1" })).toThrow("transportista y la guía");
    expect(() => planShipmentChange(delivered, { status: "entregado", carrier: "Olva", tracking: "G-2" })).toThrow("transportista y la guía");
    expect(planShipmentChange(delivered, { status: "incidencia", carrier: " Olva ", tracking: "G-1" })).toEqual({ requireSupplierPurchases: false });
  });
});

describe("assertLogisticsEditable", () => {
  it("bloquea el flete de un pedido entregado", () => {
    expect(() => assertLogisticsEditable(deliveredOrder)).toThrow("flete");
    expect(() => assertLogisticsEditable({ status: "en-camino" })).not.toThrow();
  });
});

describe("planCustomerCancel", () => {
  it("cancela un pedido pendiente sin pagar", () => {
    expect(() => planCustomerCancel(sourcingOrder)).not.toThrow();
    expect(() => planCustomerCancel({ ...sourcingOrder, sourcingStatus: "pendiente" })).not.toThrow();
  });

  it("no cancela pedidos pagados, en proceso o ya cancelados", () => {
    expect(() => planCustomerCancel({ ...sourcingOrder, paymentStatus: "confirmado", status: "confirmado" })).toThrow(OrderOperationError);
    expect(() => planCustomerCancel({ ...sourcingOrder, status: "preparando" })).toThrow(OrderOperationError);
    expect(() => planCustomerCancel({ ...sourcingOrder, status: "cancelado" })).toThrow("ya está cancelado");
  });

  it("no cancela si ya hay un pago registrado o un cobro con tarjeta en curso", () => {
    expect(() => planCustomerCancel({ ...sourcingOrder, paymentReference: "OP-1" })).toThrow("registraste un pago");
    expect(() => planCustomerCancel({ ...sourcingOrder, cardAttemptStatus: "procesando" })).toThrow("tarjeta");
  });
});
