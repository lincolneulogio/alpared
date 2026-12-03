/**
 * Vocabulario del catálogo. AlpaRed vende ovinos y camélidos; los tipos retirados
 * solo quedan en pedidos antiguos. El sustantivo depende del tipo:
 * - animales vivos → "ejemplar"
 * - otros (y tipos retirados de pedidos antiguos) → "producto"
 * - listas que mezclan ambos (carrito, pedidos, catálogo) → "artículo"
 *
 * Los tres sustantivos son masculinos, así que los adjetivos concuerdan igual.
 */

import type { ProductTypeValue } from "@/lib/catalog/product-types";

export type CatalogItemType = ProductTypeValue;

export const MIXED_ITEM_NOUN = { singular: "artículo", plural: "artículos" } as const;

const NOUNS = {
  animal: { singular: "ejemplar", plural: "ejemplares" },
  goods: { singular: "producto", plural: "productos" },
} as const;

export interface NounOptions {
  plural?: boolean;
  capitalize?: boolean;
}

function format(word: string, capitalize = false): string {
  return capitalize ? word.charAt(0).toUpperCase() + word.slice(1) : word;
}

/** Sustantivo para un elemento del catálogo según su tipo. Sin tipo, usa el término neutro. */
export function itemNoun(type: CatalogItemType | string | null | undefined, options: NounOptions = {}): string {
  const nouns = type === "animal-vivo" ? NOUNS.animal : type ? NOUNS.goods : MIXED_ITEM_NOUN;
  return format(options.plural ? nouns.plural : nouns.singular, options.capitalize);
}

/** "1 artículo", "3 artículos" (o con el sustantivo del tipo si se indica). */
export function countItems(count: number, type?: CatalogItemType | string | null): string {
  return `${count} ${itemNoun(type, { plural: count !== 1 })}`;
}

/** Etiqueta de "sin existencias": "agotado" no se dice de un animal. */
export function outOfStockLabel(type: CatalogItemType | string | null | undefined): string {
  return type === "animal-vivo" ? "Ejemplar no disponible" : `${itemNoun(type, { capitalize: true })} agotado`;
}
