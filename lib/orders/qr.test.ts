import { describe, expect, it } from "vitest";
import { generateQrDataUrl } from "./qr";

describe("generateQrDataUrl", () => {
  it("genera un string Data URL base64 válido con cabecera image/png", async () => {
    const dataUrl = await generateQrDataUrl("https://alpared.pe/pedidos/TEST-1");
    expect(dataUrl).toMatch(/^data:image\/png;base64,/);
  });
});
