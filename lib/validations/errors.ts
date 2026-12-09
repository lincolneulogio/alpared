import { z } from "zod";

/**
 * Mensajes de validación en español para toda la app.
 *
 * Los formularios no usan la validación nativa del navegador: el backend valida
 * con zod y devuelve el primer problema como `error`, más `fieldErrors` por
 * campo. Los mensajes escritos en cada esquema tienen prioridad sobre estos.
 */
const FIELD_LABELS: Record<string, string> = {
  acceptedTerms: "Los términos",
  termsAccepted: "Los términos",
  address: "La dirección",
  amount: "El monto",
  amountCents: "El monto",
  answer: "La respuesta",
  availability: "La disponibilidad",
  availableQuantity: "La cantidad disponible",
  businessName: "La razón social",
  carrier: "La transportista",
  categoryId: "La categoría",
  comment: "El comentario",
  companyName: "El nombre de la empresa",
  confirmPassword: "La confirmación de contraseña",
  contactEmail: "El correo de contacto",
  contactName: "El nombre",
  contactPhone: "El teléfono de contacto",
  content: "El contenido",
  cost: "El costo",
  costCents: "El costo",
  costPrice: "El precio del productor",
  country: "El país",
  days: "Los días",
  department: "El departamento",
  description: "La descripción",
  discountPerAnimalCents: "El descuento por animal",
  district: "El distrito",
  dni: "El DNI",
  email: "El correo",
  fixedCosts: "Los costos fijos",
  image: "La imagen",
  imageGallery: "Las imágenes",
  highlights: "Las características",
  specifications: "Las especificaciones",
  imageSrc: "La imagen",
  incomeTaxRate: "La tasa de impuesto",
  label: "La etiqueta",
  legalName: "La razón social",
  location: "La ubicación",
  logisticsCostCents: "El costo de flete",
  logisticsPerAnimalCents: "El flete por animal",
  message: "El mensaje",
  method: "El método",
  minAnimals: "El mínimo de animales",
  minOrderQuantity: "El pedido mínimo",
  name: "El nombre",
  notes: "Las notas",
  password: "La contraseña",
  phone: "El teléfono",
  phoneNumber: "El teléfono",
  price: "El precio",
  priceCents: "El precio",
  province: "La provincia",
  qty: "La cantidad",
  quantity: "La cantidad",
  question: "La pregunta",
  quote: "El testimonio",
  rating: "La calificación",
  reason: "El motivo",
  reference: "La referencia",
  rejectReason: "El motivo del rechazo",
  reply: "La respuesta",
  role: "El rol",
  ruc: "El RUC",
  sku: "El código",
  sortOrder: "El orden",
  stock: "El stock",
  subject: "El asunto",
  subtitle: "El subtítulo",
  text: "El texto",
  title: "El título",
  token: "El token",
  type: "El tipo",
  unit: "La unidad",
  unitCostCents: "El costo unitario",
  value: "El valor",
  year: "El año",
};

function fieldLabel(path: readonly PropertyKey[] | undefined): string {
  const key = [...(path ?? [])].reverse().find((part): part is string => typeof part === "string");
  if (!key) return "El dato";
  return FIELD_LABELS[key] ?? `El campo «${key}»`;
}

type ZodIssue = z.core.$ZodRawIssue;

function sizeMessage(label: string, issue: { origin?: string; minimum?: unknown; maximum?: unknown; inclusive?: boolean }, kind: "min" | "max"): string {
  const limit = Number(kind === "min" ? issue.minimum : issue.maximum);
  const inclusive = issue.inclusive !== false;
  if (issue.origin === "string") {
    if (kind === "min" && limit <= 1) return agree(label, "obligatori");
    return kind === "min"
      ? `${label} debe tener al menos ${limit} caracteres.`
      : `${label} no puede superar los ${limit} caracteres.`;
  }
  if (issue.origin === "array" || issue.origin === "set") {
    return kind === "min"
      ? `${label} debe tener al menos ${limit} elemento${limit === 1 ? "" : "s"}.`
      : `${label} admite como máximo ${limit} elementos.`;
  }
  if (kind === "min") {
    return inclusive ? `${label} debe ser mayor o igual a ${limit}.` : `${label} debe ser mayor que ${limit}.`;
  }
  return inclusive ? `${label} debe ser menor o igual a ${limit}.` : `${label} debe ser menor que ${limit}.`;
}

/** "obligatori" → obligatorio/a/os/as según el artículo de la etiqueta. */
function agree(label: string, stem: string): string {
  const article = label.split(" ")[0];
  const suffix = { El: "o", La: "a", Los: "os", Las: "as" }[article] ?? "o";
  const verb = article === "Los" || article === "Las" ? "son" : "es";
  return `${label} ${verb} ${stem}${suffix}.`;
}

function isEmpty(input: unknown): boolean {
  return input === undefined || input === null || (typeof input === "string" && input.trim() === "");
}

/** Traduce un issue de zod a un mensaje en español con el nombre del campo. */
export function spanishIssueMessage(issue: ZodIssue): string {
  const label = fieldLabel(issue.path);
  switch (issue.code) {
    case "invalid_type":
      return isEmpty(issue.input) ? agree(label, "obligatori") : `${label} tiene un valor inválido.`;
    case "too_small":
      if (issue.origin === "string" && isEmpty(issue.input)) return agree(label, "obligatori");
      return sizeMessage(label, issue, "min");
    case "too_big":
      return sizeMessage(label, issue, "max");
    case "invalid_format":
      if (isEmpty(issue.input)) return agree(label, "obligatori");
      if (issue.format === "email") return `${agree(label, "inválid").slice(0, -1)}: usa el formato nombre@dominio.com.`;
      if (issue.format === "url") return `${label} no es una URL válida.`;
      return `${label} tiene un formato inválido.`;
    case "invalid_value":
      if (issue.values.length === 1 && issue.values[0] === true) return `Debes aceptar ${label.toLowerCase()}.`;
      if (isEmpty(issue.input)) return agree(label, "obligatori");
      return `${label} tiene un valor no permitido.`;
    case "invalid_union":
      return isEmpty(issue.input) ? agree(label, "obligatori") : `${label} tiene un valor inválido.`;
    case "unrecognized_keys":
      return `Hay campos no permitidos: ${issue.keys.join(", ")}.`;
    case "not_multiple_of":
      return `${label} debe ser múltiplo de ${String(issue.divisor)}.`;
    default:
      return agree(label, "inválid");
  }
}

z.config({ customError: spanishIssueMessage });

/** Primer mensaje legible de un error de validación. */
export function firstIssueMessage(error: z.ZodError, fallback = "Revisa los datos ingresados."): string {
  return error.issues[0]?.message ?? fallback;
}

/** Mensajes por campo (`"items.0.qty"` → mensaje) para resaltar el formulario. */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const result: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.map(String).join(".") || "_form";
    result[key] ??= issue.message;
  }
  return result;
}

/** Respuesta 400 estándar para datos inválidos. */
export function invalidInput(error: z.ZodError, init: { headers?: HeadersInit } = {}): Response {
  return Response.json(
    { error: firstIssueMessage(error), fieldErrors: fieldErrors(error) },
    { status: 400, headers: init.headers },
  );
}
