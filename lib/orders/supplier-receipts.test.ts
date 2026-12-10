import { describe, expect, it } from "vitest";

import { isReceiptForPayment, supplierReceiptFolder } from "./supplier-receipts";

const order = "01JORDER0000000000000000AA";
const item = "01JITEM00000000000000000BB";

describe("comprobantes de pago a productores", () => {
  it("la carpeta identifica pedido, línea y parte del pago", () => {
    expect(supplierReceiptFolder(order, item, "advance")).toBe(`supplier-payment-receipts/${order}_${item}_advance`);
    expect(() => supplierReceiptFolder("../x", item, "advance")).toThrow(RangeError);
  });

  it("solo acepta el comprobante subido para ese pago", () => {
    const key = `${supplierReceiptFolder(order, item, "advance")}/5f1c.pdf`;
    expect(isReceiptForPayment(key, order, item, "advance")).toBe(true);
    expect(isReceiptForPayment(key, order, item, "balance")).toBe(false);
    expect(isReceiptForPayment(key, "01JOTHERORDER0000000000000", item, "advance")).toBe(false);
    expect(isReceiptForPayment(key, order, "01JOTHERITEM00000000000000", "advance")).toBe(false);
    expect(isReceiptForPayment(`${key}/extra`, order, item, "advance")).toBe(false);
    expect(isReceiptForPayment(`supplier-payment-receipts/${order}_${item}_advance/`, order, item, "advance")).toBe(false);
  });
});
