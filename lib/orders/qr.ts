import QRCode from "qrcode";

/**
 * Genera un código QR en formato Base64 Data URL (image/png)
 * apto para incrustar en PDF o elementos <img src="..." />.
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
