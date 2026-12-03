"use client";

import { useState } from "react";
import { BadgeCheck } from "lucide-react";

import { AdminCard, AdminEmpty } from "@/components/admin";
import { PillTabs } from "./site/PillTabs";
import { ReviewItem } from "./site/ReviewItem";
import { ReviewReplyModal } from "./site/ReviewReplyModal";
import { ReviewStats } from "./site/ReviewStats";
import { REVIEW_FILTERS, matchesFilter, type AdminReview, type ReviewFilter } from "./site/reviewTypes";
import { useReviews } from "./site/useReviews";

export function ValoracionesView(): React.JSX.Element {
  const { reviews, loading, error, busyId, update, promote } = useReviews();
  const [filter, setFilter] = useState<ReviewFilter>("todas");
  const [replying, setReplying] = useState<AdminReview | null>(null);

  const counts: Record<ReviewFilter, number> = {
    todas: reviews.length,
    publicadas: reviews.filter((r) => r.isVisible).length,
    ocultas: reviews.filter((r) => !r.isVisible).length,
    "sin-respuesta": reviews.filter((r) => !r.reply).length,
  };
  const visible = reviews.filter((r) => matchesFilter(r, filter));
  const average = counts.publicadas > 0
    ? reviews.filter((r) => r.isVisible).reduce((sum, r) => sum + r.rating, 0) / counts.publicadas
    : null;

  return (
    <div className="space-y-4">
      <ReviewStats average={average} published={counts.publicadas} unanswered={counts["sin-respuesta"]} />

      <PillTabs
        items={REVIEW_FILTERS.map(({ id, label }) => ({ id, label: <>{label} <span className="font-normal opacity-80">({counts[id]})</span></> }))}
        value={filter}
        onChange={setFilter}
        ariaLabel="Filtrar valoraciones"
        className="flex-wrap dark:border dark:border-border dark:bg-card"
        tabClassName="px-3"
      />

      {error ? <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p> : null}

      <AdminCard>
        <p className="mb-3 flex items-start gap-2 rounded-lg bg-[#faf8f1] p-3 text-[12px] text-[#475467] dark:bg-muted dark:text-muted-foreground">
          <BadgeCheck size={15} className="mt-px shrink-0 text-primary" />
          Solo pueden valorar clientes con un pedido entregado de ese artículo. Ocultar una valoración la retira de la tienda y del promedio de estrellas, sin borrarla.
        </p>
        {loading ? <AdminEmpty text="Cargando valoraciones…" /> : visible.length === 0 ? (
          <AdminEmpty text={reviews.length === 0 ? "Aún no hay valoraciones. Aparecerán aquí cuando los clientes valoren artículos entregados." : "No hay valoraciones en este filtro."} />
        ) : (
          <ul className="divide-y divide-[#eef0ec] dark:divide-border">
            {visible.map((review) => (
              <ReviewItem
                key={review.id}
                review={review}
                disabled={busyId !== null}
                onToggleVisible={() => void update(review, { isVisible: !review.isVisible }, review.isVisible ? "Valoración oculta" : "Valoración publicada")}
                onReply={() => setReplying(review)}
                onPromote={() => void promote(review)}
              />
            ))}
          </ul>
        )}
      </AdminCard>

      {replying ? (
        <ReviewReplyModal
          review={replying}
          busy={busyId === replying.id}
          onClose={() => setReplying(null)}
          onSave={async (reply) => {
            const ok = await update(replying, { reply }, reply ? "Respuesta publicada" : "Respuesta eliminada");
            if (ok) setReplying(null);
          }}
        />
      ) : null}
    </div>
  );
}
