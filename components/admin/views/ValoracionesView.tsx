"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useQueryClient } from "@tanstack/react-query";
import { BadgeCheck, MessageSquareReply, Quote, Star } from "lucide-react";
import { toast } from "sonner";

import {
  AdminCard,
  AdminEmpty,
  AdminModal,
  AdminSwitch,
  GhostButton,
  PrimaryButton,
  adminInput,
  type AdminBase,
} from "@/components/admin";
import { api, readApiError } from "@/lib/http";
import { cn } from "@/lib/utils";

type AdminReview = {
  id: string;
  rating: number;
  comment: string;
  isVisible: boolean;
  reply: string | null;
  repliedAt: string | null;
  createdAt: string;
  productName: string;
  productSlug: string;
  customerName: string;
  customerEmail: string;
  promoted: boolean;
};

type Filter = "todas" | "publicadas" | "ocultas" | "sin-respuesta";
const FILTERS: [Filter, string][] = [
  ["todas", "Todas"],
  ["sin-respuesta", "Sin responder"],
  ["publicadas", "Publicadas"],
  ["ocultas", "Ocultas"],
];

const formatDate = (value: string) => new Intl.DateTimeFormat("es-PE", { dateStyle: "medium" }).format(new Date(value));

function Stars({ rating, size = 13 }: { rating: number; size?: number }) {
  return (
    <span className="flex gap-0.5" aria-label={`${rating} de 5 estrellas`}>
      {Array.from({ length: 5 }).map((_, i) => (
        <Star key={i} size={size} className={i < rating ? "fill-[#fbbf24] text-[#fbbf24]" : "text-[#d1d5db] dark:text-zinc-600"} />
      ))}
    </span>
  );
}

export function ValoracionesView({ base }: { base: AdminBase }) {
  void base;
  const queryClient = useQueryClient();
  const [reviews, setReviews] = useState<AdminReview[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>("todas");
  const [replying, setReplying] = useState<AdminReview | null>(null);

  async function load() {
    try {
      setReviews(await api.get("admin/reviews").json<AdminReview[]>());
      setError("");
    } catch (cause) {
      setError(await readApiError(cause, "No se pudieron cargar las valoraciones."));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void load(); }, []);

  async function update(review: AdminReview, patch: { isVisible?: boolean; reply?: string | null }, message: string) {
    setBusyId(review.id);
    try {
      await api.patch("admin/reviews", { json: { id: review.id, ...patch } });
      toast.success(message);
      await load();
      return true;
    } catch (cause) {
      toast.error(await readApiError(cause, "No se pudo guardar el cambio."));
      return false;
    } finally {
      setBusyId(null);
    }
  }

  async function promote(review: AdminReview) {
    setBusyId(review.id);
    try {
      await api.post("admin/reviews", { json: { id: review.id } });
      await queryClient.invalidateQueries({ queryKey: ["admin", "site"] });
      toast.success("Agregado a testimonios", { description: "Puedes editarlo en Contenido web → Testimonios." });
      await load();
    } catch (cause) {
      toast.error(await readApiError(cause, "No se pudo crear el testimonio."));
    } finally {
      setBusyId(null);
    }
  }

  const counts = useMemo(() => ({
    todas: reviews.length,
    publicadas: reviews.filter((r) => r.isVisible).length,
    ocultas: reviews.filter((r) => !r.isVisible).length,
    "sin-respuesta": reviews.filter((r) => !r.reply).length,
  }), [reviews]);

  const visible = reviews.filter((r) =>
    filter === "publicadas" ? r.isVisible
      : filter === "ocultas" ? !r.isVisible
        : filter === "sin-respuesta" ? !r.reply
          : true,
  );
  const average = counts.publicadas > 0
    ? reviews.filter((r) => r.isVisible).reduce((sum, r) => sum + r.rating, 0) / counts.publicadas
    : null;

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl bg-white p-4 shadow-[0_1px_8px_rgba(0,0,0,0.08)] dark:border dark:border-border dark:bg-card">
          <p className="text-[12px] text-[#66736a] dark:text-muted-foreground">Promedio publicado</p>
          <p className="mt-1 flex items-center gap-2 font-heading text-[22px] font-bold">
            {average !== null ? average.toFixed(1) : "—"}
            {average !== null ? <Stars rating={Math.round(average)} size={14} /> : null}
          </p>
        </div>
        <div className="rounded-xl bg-white p-4 shadow-[0_1px_8px_rgba(0,0,0,0.08)] dark:border dark:border-border dark:bg-card">
          <p className="text-[12px] text-[#66736a] dark:text-muted-foreground">Valoraciones publicadas</p>
          <p className="mt-1 font-heading text-[22px] font-bold">{counts.publicadas}</p>
        </div>
        <div className="rounded-xl bg-white p-4 shadow-[0_1px_8px_rgba(0,0,0,0.08)] dark:border dark:border-border dark:bg-card">
          <p className="text-[12px] text-[#66736a] dark:text-muted-foreground">Pendientes de respuesta</p>
          <p className="mt-1 font-heading text-[22px] font-bold">{counts["sin-respuesta"]}</p>
        </div>
      </div>

      <div className="flex flex-wrap gap-1 rounded-lg bg-white p-1 shadow-sm dark:border dark:border-border dark:bg-card" role="tablist" aria-label="Filtrar valoraciones">
        {FILTERS.map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={filter === id}
            onClick={() => setFilter(id)}
            className={cn(
              "rounded-md px-3 py-1.5 text-[12.5px] font-bold transition-colors",
              filter === id ? "bg-primary text-white" : "text-[#66736a] hover:text-primary dark:text-muted-foreground dark:hover:text-[#78c895]",
            )}
          >
            {label} <span className="font-normal opacity-80">({counts[id]})</span>
          </button>
        ))}
      </div>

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
              <li key={review.id} className={cn("py-4", !review.isVisible && "opacity-70")}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <Link href={`/catalogo/${encodeURIComponent(review.productSlug)}`} target="_blank" className="text-[13px] font-bold text-primary hover:underline dark:text-[#78c895]">
                      {review.productName}
                    </Link>
                    <p className="mt-0.5 text-[12px] text-[#66736a] dark:text-muted-foreground">
                      {review.customerName} · {review.customerEmail} · {formatDate(review.createdAt)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={cn(
                      "rounded-full px-2 py-0.5 text-[11px] font-bold",
                      review.isVisible ? "bg-[#1a7f4b]/10 text-[#1a7f4b] dark:bg-emerald-500/15 dark:text-[#78c895]" : "bg-zinc-100 text-zinc-500 dark:bg-zinc-500/15 dark:text-zinc-300",
                    )}>
                      {review.isVisible ? "Publicada" : "Oculta"}
                    </span>
                    <AdminSwitch
                      checked={review.isVisible}
                      disabled={busyId !== null}
                      label={`${review.isVisible ? "Ocultar" : "Publicar"} valoración de ${review.customerName}`}
                      onChange={() => void update(review, { isVisible: !review.isVisible }, review.isVisible ? "Valoración oculta" : "Valoración publicada")}
                    />
                  </div>
                </div>

                <div className="mt-2"><Stars rating={review.rating} /></div>
                <p className="mt-1.5 whitespace-pre-line text-[13px] leading-relaxed text-[#475467] dark:text-gray-300">{review.comment}</p>

                {review.reply ? (
                  <div className="mt-3 rounded-lg border-l-2 border-primary bg-[#f4f6f0] px-3 py-2 dark:bg-muted">
                    <p className="text-[12px] font-bold">Respuesta de AlpaRed{review.repliedAt ? <span className="ml-1 font-normal text-[#929b94]">· {formatDate(review.repliedAt)}</span> : null}</p>
                    <p className="mt-1 whitespace-pre-line text-[12.5px] leading-relaxed text-[#475467] dark:text-gray-300">{review.reply}</p>
                  </div>
                ) : null}

                <div className="mt-3 flex flex-wrap gap-2">
                  <GhostButton className="px-3 py-1.5 text-[12px]" disabled={busyId !== null} onClick={() => setReplying(review)}>
                    <MessageSquareReply size={13} /> {review.reply ? "Editar respuesta" : "Responder"}
                  </GhostButton>
                  {review.promoted ? (
                    <span className="inline-flex items-center gap-1.5 rounded-lg bg-accent/10 px-3 py-1.5 text-[12px] font-bold text-[#8a5a00] dark:text-accent">
                      <Quote size={13} /> En testimonios de inicio
                    </span>
                  ) : (
                    <GhostButton
                      className="px-3 py-1.5 text-[12px]"
                      disabled={busyId !== null || !review.isVisible}
                      title={review.isVisible ? undefined : "Publica la valoración para poder usarla como testimonio"}
                      onClick={() => void promote(review)}
                    >
                      <Quote size={13} /> Usar como testimonio
                    </GhostButton>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </AdminCard>

      {replying ? (
        <ReplyModal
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

function ReplyModal({ review, busy, onClose, onSave }: {
  review: AdminReview;
  busy: boolean;
  onClose: () => void;
  onSave: (reply: string | null) => Promise<void>;
}) {
  const [text, setText] = useState(review.reply ?? "");
  return (
    <AdminModal title={review.reply ? "Editar respuesta" : "Responder valoración"} onClose={() => { if (!busy) onClose(); }}>
      <form
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          void onSave(text.trim() || null);
        }}
      >
        <div className="rounded-lg bg-[#faf8f1] p-3 text-[12.5px] dark:bg-muted">
          <p className="flex items-center justify-between gap-2 font-bold">{review.customerName} <Stars rating={review.rating} size={12} /></p>
          <p className="mt-1 whitespace-pre-line text-[#475467] dark:text-gray-300">{review.comment}</p>
        </div>
        <label className="block text-[12.5px] font-bold">
          Respuesta pública
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={2000}
            rows={5}
            placeholder="Agradece al cliente o responde a su comentario. Se mostrará debajo de su valoración en la tienda."
            className={`${adminInput} mt-1.5 resize-y leading-relaxed`}
          />
        </label>
        <p className="text-[11.5px] text-[#66736a] dark:text-muted-foreground">Deja el campo vacío y guarda para quitar la respuesta.</p>
        <div className="grid grid-cols-2 gap-2">
          <GhostButton disabled={busy} onClick={onClose}>Cancelar</GhostButton>
          <PrimaryButton type="submit" disabled={busy}>{busy ? "Guardando…" : "Guardar respuesta"}</PrimaryButton>
        </div>
      </form>
    </AdminModal>
  );
}
