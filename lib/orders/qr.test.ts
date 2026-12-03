import { describe, expect, it } from "vitest";
import { buildSunatQrPayload, generateQrDataUrl } from "./qr";

describe("buildSunatQrPayload", () => {
  it("genera la cadena con el formato canónico de SUNAT para Boleta de Venta", () => {
    const payload = buildSunatQrPayload({
      rucEmisor: "20601234567",
      documentKind: "boleta",
      fiscalSeries: "B001",
      fiscalNumber: 42,
      igv: 18.0,
      total: 118.0,
      dateISO: "2026-10-09T15:00:00Z",
      buyerDni: "74839201",
    });

    expect(payload).toBe(
      "20601234567|03|B001|00000042|18.00|118.00|2026-10-09|1|74839201|"
    );
  });

  it("genera la cadena con el formato canónico de SUNAT para Factura Electrónica con RUC", () => {
    const payload = buildSunatQrPayload({
      rucEmisor: "20601234567",
      documentKind: "factura",
      fiscalSeries: "F001",
      fiscalNumber: 5,
      igv: 36.0,
      total: 236.0,
      dateISO: "2026-10-09T20:00:00Z",
      buyerRuc: "20100088899",
    });

    expect(payload).toBe(
      "20601234567|01|F001|00000005|36.00|236.00|2026-10-09|6|20100088899|"
    );
  });
});

describe("generateQrDataUrl", () => {
  it("genera un string Data URL base64 válido con cabecera image/png", async () => {
    const dataUrl = await generateQrDataUrl("https://alpared.pe/pedidos/TEST-1");
    expect(dataUrl).toMatch(/^data:image\/png;base64,/);
  });
});
