/**
 * Certificados que respaldan un artículo (sanidad, SENASA, registro genealógico).
 * Se publican en la ficha del producto; los archivos viven en UploadThing bajo una
 * carpeta por producto, para que el servidor compruebe a qué artículo pertenecen.
 */

export const CERTIFICATE_TYPES = ["senasa", "sanidad", "genealogia", "otro"] as const;
export type CertificateType = (typeof CERTIFICATE_TYPES)[number];

export const CERTIFICATE_TYPE_LABELS: Record<CertificateType, string> = {
  senasa: "Certificado SENASA",
  sanidad: "Certificado sanitario o de vacunas",
  genealogia: "Registro genealógico",
  otro: "Otro documento",
};

export const PRODUCT_CERTIFICATE_ROOT = "product-certificates";

const ID_PATTERN = /^[a-zA-Z0-9_-]{1,128}$/;
const FILE_PATTERN = /^[a-zA-Z0-9_.-]{1,200}$/;
const UPLOAD_HOSTS = [/^[a-z0-9-]+\.ufs\.sh$/i, /^utfs\.io$/i];

export function isCertificateType(value: string): value is CertificateType {
  return (CERTIFICATE_TYPES as readonly string[]).includes(value);
}

export function certificateTypeLabel(type: string): string {
  return isCertificateType(type) ? CERTIFICATE_TYPE_LABELS[type] : CERTIFICATE_TYPE_LABELS.otro;
}

/** Carpeta de los certificados de un artículo. */
export function certificateFolder(productId: string): string {
  if (!ID_PATTERN.test(productId)) throw new RangeError("Identificador de artículo no válido para un certificado.");
  return `${PRODUCT_CERTIFICATE_ROOT}/${productId}`;
}

/** true si la clave del archivo se subió para ese artículo. */
export function isCertificateKeyFor(key: string, productId: string): boolean {
  if (!ID_PATTERN.test(productId)) return false;
  const folder = `${certificateFolder(productId)}/`;
  return key.startsWith(folder) && FILE_PATTERN.test(key.slice(folder.length));
}

/** Solo se aceptan URLs públicas de UploadThing: evita enlazar archivos de terceros desde la ficha. */
export function isUploadedFileUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && UPLOAD_HOSTS.some((host) => host.test(url.hostname)) && url.pathname.startsWith("/f/");
  } catch {
    return false;
  }
}
