import { describe, expect, it } from "vitest";
import { acceptsPaymentProof, customerReceiptFolder, isCustomerReceiptKeyFor } from "./payment-proof";

const payable = { sourcingStatus: "confirmado", status: "pendiente", paymentStatus: "pendiente", paymentMethod: "yape" };

describe("comprobante de pago del cliente", () => {
  it("se acepta con la disponibilidad confirmada y el adelanto pendiente, por Yape o transferencia", () => {
    expect(acceptsPaymentProof(payable)).toBe(true);
    expect(acceptsPaymentProof({ ...payable, paymentMethod: "transferencia" })).toBe(true);
    expect(acceptsPaymentProof({ ...payable, paymentMethod: "tarjeta" })).toBe(false);
    expect(acceptsPaymentProof({ ...payable, sourcingStatus: "pendiente" })).toBe(false);
    expect(acceptsPaymentProof({ ...payable, paymentStatus: "confirmado" })).toBe(false);
    expect(acceptsPaymentProof({ ...payable, status: "cancelado" })).toBe(false);
  });

  it("solo admite capturas subidas para el mismo pedido", () => {
    expect(customerReceiptFolder("ord_1")).toBe("customer-payment-receipts/ord_1");
    expect(isCustomerReceiptKeyFor("customer-payment-receipts/ord_1/a.jpg", "ord_1")).toBe(true);
    expect(isCustomerReceiptKeyFor("customer-payment-receipts/ord_2/a.jpg", "ord_1")).toBe(false);
    expect(isCustomerReceiptKeyFor("customer-payment-receipts/ord_1/../a.jpg", "ord_1")).toBe(false);
    expect(() => customerReceiptFolder("../x")).toThrow(RangeError);
  });
});
