"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { BadgeCheck, Star } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";


import { api, readApiError } from "@/lib/http";
import { useSession } from "@/components/cuenta/SessionContext";
import { isAdminRole } from "@/lib/admin-permissions";
import { useSiteSnapshot } from "@/lib/site/use-site";
import type { CatalogProduct } from "@/components/catalog/data";
import { itemNoun } from "@/lib/catalog/terminology";
import { getHighlights, getLongDescription, getSpecs } from "./data";
import { CertificatesDownload } from "./CertificatesDownload";
import { ImageZoom } from "@/components/ui/ImageZoom";

const TABS = ["descripcion", "caracteristicas", "adicional", "valoraciones"] as const;
type Tab = (typeof TABS)[number];

const TAB_LABELS: Record<Tab, string> = {
  descripcion: "Descripción",
  caracteristicas: "Características",
  adicional: "Información adicional",
  valoraciones: "Valoraciones",
};

interface Review {
  id: string;
  name: string;
  date: string;
  rating: number;
  text: string;
  reply: { text: string; date: string } | null;
}

interface ReviewData {
  reviews: Review[];
  reviewCount: number;
  averageRating: number | null;
}

export function ProductTabs({
  product,
  productSlug,
  initialReviews,
}: {
  product: CatalogProduct;
  productSlug: string;
  initialReviews: Review[];
}) {
  const [tab, setTab] = useState<Tab>("descripcion");
  const [reviews, setReviews] = useState(initialReviews);
  const [reviewCount, setReviewCount] = useState(product.reviewCount ?? initialReviews.length);
  const [averageRating, setAverageRating] = useState(product.averageRating ?? null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [reviewError, setReviewError] = useState("");
  const { isLoggedIn, isPending, role } = useSession();
  const customerView = !isPending && role === "CUSTOMER";
  const staffView = !isPending && isAdminRole(role);
  const noun = itemNoun(product.type);
  const { settings } = useSiteSnapshot();
  const highlights = getHighlights(product);
  const specs = getSpecs(product);
  const paymentMethods = Object.entries(settings.paymentMethods)
    .filter(([method, enabled]) => enabled && method !== "efectivo")
    .map(([method]) => method === "yape" ? "Yape" : method === "transferencia" ? "Transferencia" : "Tarjeta");

  const submitReview = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setReviewError("");
    setSubmitting(true);
    try {
      const result = await api.post(`catalog/products/${encodeURIComponent(productSlug)}/reviews`, {
        json: { rating, comment },
      }).json<ReviewData>();
      setReviews(result.reviews);
      setReviewCount(result.reviewCount);
      setAverageRating(result.averageRating);
      setComment("");
      toast.success("Tu valoración verificada ya está publicada.");
    } catch (error) {
      setReviewError(await readApiError(error, "No se pudo guardar tu valoración. Inténtalo nuevamente."));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mt-10">
      <div role="tablist" aria-label={`Información del ${noun}`} className="flex gap-1 overflow-x-auto border-b border-[#e5e8e3] [scrollbar-width:none] sm:gap-6 [&::-webkit-scrollbar]:hidden">
        {TABS.map((currentTab) => (
          <button
            key={currentTab}
            type="button"
            role="tab"
            aria-selected={tab === currentTab}
            onClick={() => setTab(currentTab)}
            className={cn(
              "relative shrink-0 px-2 py-3 text-[12px] font-medium whitespace-nowrap transition-colors sm:px-3 sm:text-[13px]",
              tab === currentTab ? "font-bold text-[#17251c]" : "text-[#66736a] hover:text-primary",
            )}
          >
            {TAB_LABELS[currentTab]}
            {currentTab === "valoraciones" ? ` (${reviewCount})` : null}
            {tab === currentTab ? <span aria-hidden className="absolute inset-x-2 -bottom-px h-0.5 rounded-full bg-primary" /> : null}
          </button>
        ))}
      </div>

      <div className="py-7">
        {tab === "descripcion" ? (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-[1fr_280px_1fr]">
            <div>
              <h2 className="font-heading text-[22px] font-bold text-[#17251c]">Descripción del {noun}</h2>
              <p className="mt-3 whitespace-pre-line text-[13.5px] leading-relaxed text-[#475467]">{getLongDescription(product)}</p>
            </div>
            <ul className="h-fit space-y-2.5 rounded-xl bg-[#faf8f1] p-5">
              {highlights.map((highlight) => (
                <li key={highlight} className="flex items-center gap-2.5 text-[12.5px] font-medium text-[#344054]">
                  <BadgeCheck size={16} className="shrink-0 text-primary" />
                  {highlight}
                </li>
              ))}
              {highlights.length === 0 ? <li className="text-[12.5px] text-[#66736a]">No se han registrado características adicionales para este {noun}.</li> : null}
            </ul>
            <div className="relative aspect-[16/9] h-fit overflow-hidden rounded-xl lg:aspect-[4/3]">
              <ImageZoom wrapElement="div" zoomMargin={24}>
                <Image src={product.imageSrc} alt={product.name} fill sizes="(max-width: 1024px) 100vw, 360px" unoptimized={product.imageSrc.startsWith("https://")} className="object-cover cursor-zoom-in" />
              </ImageZoom>
            </div>
            {product.certificates?.length ? (
              <div className="md:col-span-2 lg:col-span-3">
                <CertificatesDownload certificates={product.certificates} />
              </div>
            ) : null}
          </div>
        ) : null}

        {tab === "caracteristicas" ? (
          specs.length > 0 ? (
            <div className="max-w-2xl overflow-x-auto rounded-xl border border-[#eef0ec]">
              <table className="w-full min-w-[320px] bg-white text-left text-[12px] sm:text-[13px]">
                <tbody className="divide-y divide-[#eef0ec]">
                  {specs.map((row) => (
                    <tr key={row.label}>
                      <th scope="row" className="w-28 shrink-0 bg-[#faf8f1] px-4 py-3 font-bold text-[#17251c] sm:w-44">{row.label}</th>
                      <td className="px-4 py-3 break-words text-[#475467]">{row.value}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : <p className="rounded-xl bg-[#faf8f1] p-5 text-[13px] text-[#66736a]">Todavía no se han registrado especificaciones para este {noun}.</p>
        ) : null}

        {tab === "adicional" ? (
          <div className="space-y-6">
            <div className="grid max-w-3xl gap-3 sm:grid-cols-3">
              <div className="rounded-xl bg-[#faf8f1] p-4">
                <p className="text-[13px] font-bold text-[#17251c]">Entrega</p>
                <p className="mt-1 text-[12.5px] leading-relaxed text-[#66736a]">El flete está incluido. La disponibilidad y las condiciones se confirman antes del pago.</p>
              </div>
              <div className="rounded-xl bg-[#faf8f1] p-4">
                <p className="text-[13px] font-bold text-[#17251c]">Métodos de pago</p>
                <p className="mt-1 text-[12.5px] leading-relaxed text-[#66736a]">{paymentMethods.join(", ") || "Consultar disponibilidad"}</p>
              </div>
              <div className="rounded-xl bg-[#faf8f1] p-4">
                <p className="text-[13px] font-bold text-[#17251c]">Instrucciones de pago</p>
                <p className="mt-1 text-[12.5px] leading-relaxed text-[#66736a]">Paga desde tu cuenta después de que confirmemos el pedido.</p>
                <Link href="/terminos" className="mt-2 inline-block text-[12px] font-bold text-primary hover:underline">Ver términos de compra</Link>
              </div>
            </div>
          </div>
        ) : null}

        {tab === "valoraciones" ? (
          <div className="grid max-w-3xl gap-5">
            {reviewCount > 0 && averageRating !== null ? (
              <p className="flex items-center gap-2 text-sm font-semibold text-[#344054]">
                <span className="flex text-accent" aria-hidden>{Array.from({ length: 5 }, (_, index) => <Star key={index} size={15} fill={index < Math.round(averageRating) ? "currentColor" : "none"} />)}</span>
                {averageRating.toFixed(1)} de 5 · {reviewCount} valoración{reviewCount === 1 ? "" : "es"}
              </p>
            ) : <p className="text-[13px] text-[#66736a]">Este {noun} todavía no tiene valoraciones.</p>}

            {reviews.map((review) => (
              <article key={review.id} className="rounded-xl border border-[#eef0ec] bg-white p-4">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-[13px] font-bold text-[#17251c]">{review.name} <span className="ml-1 font-normal text-[#929b94]">· {review.date}</span></p>
                  <span className="flex text-accent" aria-label={`${review.rating} de 5 estrellas`}>
                    {Array.from({ length: review.rating }, (_, index) => <Star key={index} size={13} fill="currentColor" />)}
                  </span>
                </div>
                <p className="mt-1.5 whitespace-pre-line text-[13px] leading-relaxed text-[#475467]">{review.text}</p>
                {review.reply ? (
                  <div className="mt-3 rounded-lg border-l-2 border-primary bg-[#f4f6f0] px-3 py-2">
                    <p className="text-[12px] font-bold text-[#17251c]">Respuesta de AlpaRed <span className="ml-1 font-normal text-[#929b94]">· {review.reply.date}</span></p>
                    <p className="mt-1 whitespace-pre-line text-[12.5px] leading-relaxed text-[#475467]">{review.reply.text}</p>
                  </div>
                ) : null}
              </article>
            ))}

            {customerView ? (
              <form noValidate onSubmit={submitReview} className="space-y-3 rounded-xl bg-[#faf8f1] p-4">
                <h3 className="text-[14px] font-bold text-[#17251c]">Valora este {noun}</h3>
                <label className="block text-[12.5px] font-bold">
                  Puntuación
                  <select value={rating} onChange={(event) => setRating(Number(event.target.value))} className="mt-1.5 block w-full rounded-lg border border-[#e5e8e3] bg-white px-3 py-2 text-sm">
                    {[5, 4, 3, 2, 1].map((value) => <option key={value} value={value}>{value} estrella{value === 1 ? "" : "s"}</option>)}
                  </select>
                </label>
                <label className="block text-[12.5px] font-bold">
                  Comentario
                  <textarea minLength={10} maxLength={2000} rows={4} value={comment} onChange={(event) => setComment(event.target.value)} className="mt-1.5 block w-full rounded-lg border border-[#e5e8e3] bg-white px-3 py-2 text-sm font-normal" placeholder={`Cuéntanos tu experiencia con este ${noun}…`} />
                </label>
                {reviewError ? <p role="alert" className="text-[12px] text-red-700">{reviewError}</p> : null}
                <button type="submit" disabled={submitting} className="rounded-lg bg-primary px-4 py-2.5 text-[12.5px] font-bold text-white disabled:opacity-60">{submitting ? "Publicando…" : "Publicar valoración"}</button>
                <p className="text-[11.5px] text-[#66736a]">Solo se publican valoraciones de compras entregadas y cada cuenta puede valorar una vez.</p>
              </form>
            ) : isPending ? (
              <p role="status" className="rounded-xl bg-[#faf8f1] p-4 text-[12.5px] text-[#66736a]">
                Verificando las acciones disponibles…
              </p>
            ) : staffView ? (
              <p className="rounded-xl bg-[#faf8f1] p-4 text-[12.5px] text-[#66736a]">
                Las valoraciones verificadas están disponibles para clientes de la tienda.
              </p>
            ) : isLoggedIn ? (
              <p className="rounded-xl bg-[#faf8f1] p-4 text-[12.5px] text-[#66736a]">
                Esta acción no está disponible para el rol de tu cuenta.
              </p>
            ) : (
              <p className="rounded-xl bg-[#faf8f1] p-4 text-[12.5px] text-[#66736a]">
                <Link href={`/login?next=${encodeURIComponent(`/catalogo/${productSlug}`)}`} className="font-bold text-primary hover:underline dark:text-[#78c895]">Inicia sesión</Link> y registra una compra entregada para dejar una valoración verificada.
              </p>
            )}
          </div>
        ) : null}
      </div>
    </div>
  );
}
