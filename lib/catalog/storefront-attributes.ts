/**
 * Atributos públicos de un artículo para filtrar el catálogo.
 * La procedencia se reduce a la región del productor: nunca se publica
 * su nombre ni su dirección (el registro de proveedores es interno).
 */

const PERU_REGIONS = [
  "Amazonas", "Áncash", "Apurímac", "Arequipa", "Ayacucho", "Cajamarca", "Callao", "Cusco",
  "Huancavelica", "Huánuco", "Ica", "Junín", "La Libertad", "Lambayeque", "Lima", "Loreto",
  "Madre de Dios", "Moquegua", "Pasco", "Piura", "Puno", "San Martín", "Tacna", "Tumbes", "Ucayali",
] as const;

const REGION_ALIASES: Record<string, string> = { cuzco: "Cusco", ancash: "Áncash" };

/** Minúsculas, sin tildes y sin signos: base para comparar textos escritos a mano. */
export function foldText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

/** Valor estable para URL y comparación: "Huacaya Suri" → "huacaya-suri". */
export function attributeKey(value: string): string {
  return foldText(value).replace(/ /g, "-");
}

const REGION_PATTERNS = [
  ...PERU_REGIONS.map((name) => ({ name, folded: foldText(name) })),
  ...Object.entries(REGION_ALIASES).map(([alias, name]) => ({ name, folded: alias })),
];

/**
 * Región del Perú mencionada en la ubicación del proveedor. Si hay varias,
 * gana la última ("Av. Lima 123, Puno" → Puno). Sin coincidencia devuelve null.
 */
export function regionFromLocation(location: string | null | undefined): string | null {
  if (!location) return null;
  const text = ` ${foldText(location)} `;
  let best: { name: string; index: number } | null = null;
  for (const { name, folded } of REGION_PATTERNS) {
    const index = text.lastIndexOf(` ${folded} `);
    if (index !== -1 && (!best || index > best.index)) best = { name, index };
  }
  return best?.name ?? null;
}

/** Valor de una fila de la ficha técnica por su etiqueta, sin distinguir mayúsculas ni tildes. */
export function specificationValue(
  specifications: readonly { label: string; value: string }[] | null | undefined,
  label: string,
): string | null {
  const wanted = foldText(label);
  const value = specifications?.find((row) => foldText(row.label) === wanted)?.value.trim();
  return value ? value : null;
}
