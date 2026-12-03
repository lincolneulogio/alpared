/**
 * Líneas que vende AlpaRed y lo que abarca cada una.
 * - Ovinos: carneros, ovejas y corderos.
 * - Camélidos: alpacas.
 */
export interface CatalogLine {
  readonly name: string;
  readonly includes: string;
  readonly description: string;
}

export const CATALOG_LINES = {
  ovinos: {
    name: "Ovinos",
    includes: "carneros, ovejas y corderos",
    description: "Ovinos de proveedores seleccionados de los Andes.",
  },
  camelidos: {
    name: "Camélidos",
    includes: "alpacas",
    description: "Camélidos Huacaya y Suri de proveedores seleccionados de los Andes.",
  },
} as const satisfies Record<string, CatalogLine>;

export type CatalogLineSlug = keyof typeof CATALOG_LINES;

/** Slugs que el panel puede haber generado para cada línea. */
const SLUG_ALIASES: Readonly<Record<string, CatalogLineSlug>> = {
  ovinos: "ovinos",
  ovejas: "ovinos",
  camelidos: "camelidos",
  alpacas: "camelidos",
};

export const CAMELIDOS_SLUGS = ["camelidos", "alpacas"] as const;
export const OVINOS_SLUGS = ["ovinos", "ovejas"] as const;

export function catalogLineOf(slug: string): CatalogLine | undefined {
  const line = SLUG_ALIASES[slug];
  return line ? CATALOG_LINES[line] : undefined;
}
