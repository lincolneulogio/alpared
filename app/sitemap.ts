import type { MetadataRoute } from "next";

import { getActiveCatalogProducts } from "@/lib/catalog/queries";
import { env } from "@/lib/env";
import { logger } from "@/lib/logger";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = env.NEXT_PUBLIC_APP_URL;
  const paths = ["", "/catalogo", "/ovinos", "/camelidos", "/nosotros", "/contacto", "/preguntas-frecuentes", "/privacidad", "/terminos"];
  const pages = paths.map((path) => ({ url: `${base}${path || "/"}`, lastModified: new Date() }));
  try {
    const products = await getActiveCatalogProducts();
    return [
      ...pages,
      ...products.flatMap((product) => product.slug ? [{ url: `${base}/catalogo/${product.slug}`, lastModified: new Date() }] : []),
    ];
  } catch (cause) {
    logger.error("No se pudo armar el sitemap del catálogo", { cause: cause instanceof Error ? cause.message : "error" });
    return pages;
  }
}
