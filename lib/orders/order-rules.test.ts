import { describe, expect, it } from "vitest";

import {
  OrderOperationError,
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

  it("actualizar solo la referencia no cambia el estado", () => {
    expect(planPaymentChange(sourcingOrder, { reference: "OP-9" })).toMatchObject({ changes: false, nextStatus: "pendiente" });
  });
});

describe("planShipmentChange", () => {
  it("no registra el envío de una solicitud sin pagar", () => {
    expect(() => planShipmentChange(sourcingOrder, "en-ruta")).toThrow("Confirma el pago");
  });

  it("exige las compras al productor para enviar", () => {
    expect(planShipmentChange({ ...sourcingOrder, paymentStatus: "confirmado", status: "preparando" }, "en-ruta"))
      .toEqual({ requireSupplierPurchases: true });
    expect(planShipmentChange(sourcingOrder, "preparando")).toEqual({ requireSupplierPurchases: false });
  });

  it("no marca entregado el envío sin el saldo cobrado", () => {
    const paid = { ...sourcingOrder, paymentStatus: "confirmado" as const, status: "en-camino" as const };
    expect(() => planShipmentChange(paid, "entregado")).toThrow("saldo contra entrega");
    expect(planShipmentChange({ ...paid, balanceStatus: "confirmado" }, "entregado")).toEqual({ requireSupplierPurchases: true });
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
