import { describe, expect, it } from "vitest";
import { certificateFolder, certificateTypeLabel, isCertificateKeyFor, isUploadedFileUrl } from "./certificates";

describe("certificados de producto", () => {
  it("agrupa los archivos por artículo y rechaza identificadores inseguros", () => {
    expect(certificateFolder("prod_1")).toBe("product-certificates/prod_1");
    expect(() => certificateFolder("../x")).toThrow(RangeError);
  });

  it("solo acepta claves subidas para el mismo artículo", () => {
    expect(isCertificateKeyFor("product-certificates/prod_1/abc.pdf", "prod_1")).toBe(true);
    expect(isCertificateKeyFor("product-certificates/prod_2/abc.pdf", "prod_1")).toBe(false);
    expect(isCertificateKeyFor("product-certificates/prod_1/../x.pdf", "prod_1")).toBe(false);
    expect(isCertificateKeyFor("product-certificates/prod_1/sub/x.pdf", "prod_1")).toBe(false);
  });

  it("solo enlaza archivos de UploadThing por https", () => {
    expect(isUploadedFileUrl("https://abc123.ufs.sh/f/key")).toBe(true);
    expect(isUploadedFileUrl("https://utfs.io/f/key")).toBe(true);
    expect(isUploadedFileUrl("http://abc.ufs.sh/f/key")).toBe(false);
    expect(isUploadedFileUrl("https://evil.com/f/key")).toBe(false);
    expect(isUploadedFileUrl("https://abc.ufs.sh.evil.com/f/key")).toBe(false);
    expect(isUploadedFileUrl("no es url")).toBe(false);
  });

  it("muestra una etiqueta legible para cada tipo", () => {
    expect(certificateTypeLabel("senasa")).toBe("Certificado SENASA");
    expect(certificateTypeLabel("desconocido")).toBe("Otro documento");
  });
});
