import QRCode from "qrcode";

export interface SunatQrOptions {
  rucEmisor?: string;
  documentKind?: string | null; // "factura" | "boleta"
  fiscalSeries?: string | null;
  fiscalNumber?: number | null;
  igv?: number | null;
  total: number;
  dateISO?: string;
  buyerDni?: string | null;
  buyerRuc?: string | null;
  hash?: string;
}

/**
 * Genera la cadena de texto con el formato canónico exigido por SUNAT
 * para la representación impresa de Comprobantes de Pago Electrónicos (CPE).
 *
 * Estructura:
 * RUC | Tipo Comprobante (01: Factura, 03: Boleta) | Serie | Número | IGV | Total | Fecha (YYYY-MM-DD) | Tipo Doc Adquirente (1: DNI, 6: RUC, -: Sin doc) | Num Doc Adquirente | Hash
 */
export function buildSunatQrPayload(options: SunatQrOptions): string {
  const rucEmisor = options.rucEmisor || process.env.NEXT_PUBLIC_COMPANY_RUC || "20600000000";
  const tipoDocComprobante = options.documentKind === "factura" ? "01" : "03";
  const serie = options.fiscalSeries || (options.documentKind === "factura" ? "F001" : "B001");
  const numero = String(options.fiscalNumber ?? 1).padStart(8, "0");
  const igvStr = Number(options.igv ?? 0).toFixed(2);
  const totalStr = Number(options.total).toFixed(2);

  const fechaEmision = options.dateISO
    ? options.dateISO.slice(0, 10)
    : new Date().toISOString().slice(0, 10);

  let tipoDocCliente = "-";
  let numDocCliente = "-";

  if (options.documentKind === "factura" && options.buyerRuc) {
    tipoDocCliente = "6"; // RUC
    numDocCliente = options.buyerRuc.trim();
  } else if (options.buyerDni) {
    tipoDocCliente = "1"; // DNI
    numDocCliente = options.buyerDni.trim();
  }

  const hash = options.hash ?? "";

  return [
    rucEmisor,
    tipoDocComprobante,
    serie,
    numero,
    igvStr,
    totalStr,
    fechaEmision,
    tipoDocCliente,
    numDocCliente,
    hash,
  ].join("|");
}

/**
 * Genera un código QR en formato Base64 Data URL (image/png)
 * apto para incrustar en PDF (jsPDF) o elementos <img src="..." />.
 */
export async function generateQrDataUrl(
  text: string,
  options?: QRCode.QRCodeToDataURLOptions
): Promise<string> {
  return QRCode.toDataURL(text, {
    errorCorrectionLevel: "M",
    margin: 1,
    width: options?.width ?? 160,
    color: {
      dark: "#164B2D", // Verde institucional AlpaRed
      light: "#FFFFFF",
    },
    ...options,
  });
}

/**
 * Genera un código QR en formato vectorial SVG.
 */
export async function generateQrSvg(
  text: string,
  options?: QRCode.QRCodeToStringOptions
): Promise<string> {
  return QRCode.toString(text, {
    type: "svg",
    errorCorrectionLevel: "M",
    margin: 1,
    color: {
      dark: "#164B2D",
      light: "#FFFFFF",
    },
    ...options,
  });
}
