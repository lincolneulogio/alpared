import { ImageResponse } from "next/og";
import { connection } from "next/server";

import { getActiveCatalogProductBySlug } from "@/lib/catalog/queries";
import { loadDrawableImage } from "@/lib/catalog/share-image";

export const alt = "Artículo de AlpaRed";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const BRAND_GREEN = "#164b2d";
const BRAND_GOLD = "#eba61a";
const MAX_TITLE_CHARS = 70;

function shortTitle(name: string): string {
  return name.length > MAX_TITLE_CHARS ? `${name.slice(0, MAX_TITLE_CHARS - 1).trimEnd()}…` : name;
}

/** Vista previa al compartir la ficha (WhatsApp, Facebook): foto, nombre, precio y disponibilidad. */
export default async function Image({ params }: { params: Promise<{ slug: string }> }): Promise<ImageResponse> {
  await connection();
  const { slug } = await params;
  const product = await getActiveCatalogProductBySlug(slug);
  const photo = product ? await loadDrawableImage(product.imageSrc) : null;

  return new ImageResponse(
    (
      <div style={{ display: "flex", width: "100%", height: "100%", background: BRAND_GREEN, color: "white" }}>
        {photo ? (
          // eslint-disable-next-line @next/next/no-img-element -- ImageResponse solo admite <img>.
          <img src={photo} alt="" width={630} height={630} style={{ width: 630, height: 630, objectFit: "cover" }} />
        ) : null}
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", flex: 1, padding: 56 }}>
          <div style={{ display: "flex", fontSize: 30, fontWeight: 700, letterSpacing: 4, color: BRAND_GOLD }}>ALPARED</div>
          <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
            {product ? (
              <div style={{ display: "flex", fontSize: 24, opacity: 0.8 }}>{product.categoryLabel}</div>
            ) : null}
            <div style={{ display: "flex", fontSize: photo ? 50 : 64, fontWeight: 700, lineHeight: 1.1 }}>
              {product ? shortTitle(product.name) : "Ovinos y camélidos de los Andes"}
            </div>
            {product ? (
              <div style={{ display: "flex", alignItems: "baseline", gap: 12 }}>
                <span style={{ fontSize: 46, fontWeight: 700, color: BRAND_GOLD }}>{product.price}</span>
                {product.unit ? <span style={{ fontSize: 24, opacity: 0.8 }}>{product.unit}</span> : null}
              </div>
            ) : null}
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 16, fontSize: 22 }}>
            {product ? (
              <span style={{ display: "flex", padding: "8px 18px", borderRadius: 999, background: "white", color: BRAND_GREEN, fontWeight: 700 }}>
                {product.availabilityLabel}
              </span>
            ) : null}
            <span style={{ opacity: 0.85 }}>Flete incluido a todo el Perú</span>
          </div>
        </div>
      </div>
    ),
    { ...size },
  );
}
