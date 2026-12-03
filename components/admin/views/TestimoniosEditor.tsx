"use client";

import { useState } from "react";
import { MessageSquareQuote, Pencil, Plus, Star, Trash2 } from "lucide-react";

import {
  AdminCard,
  AdminModal,
  AdminSwitch,
  GhostButton,
  PrimaryButton,
  adminInput,
  useConfirm,
} from "@/components/admin";
import type { Testimonial } from "@/lib/site/types";
import { cn } from "@/lib/utils";

type Headings = { eyebrow: string; title: string; subtitle: string };

const EMPTY: Omit<Testimonial, "id"> = {
  contactName: "",
  quote: "",
  rating: 5,
  role: "",
  companyName: "",
  companyLogo: "",
  country: "Perú",
  active: true,
};

const MAX_TESTIMONIALS = 20;

export function TestimoniosEditor({
  headings,
  onHeadingsChange,
  testimonials,
  onPersist,
  busy,
}: {
  headings: Headings;
  onHeadingsChange: (patch: Partial<Headings>) => void;
  testimonials: Testimonial[];
  onPersist: (next: Testimonial[], message: string) => Promise<boolean>;
  busy: boolean;
}) {
  const [editing, setEditing] = useState<Testimonial | null>(null);
  const { confirm, dialog } = useConfirm();

  const upsert = async (item: Testimonial) => {
    const exists = testimonials.some(({ id }) => id === item.id);
    const next = exists ? testimonials.map((t) => (t.id === item.id ? item : t)) : [...testimonials, item];
    if (await onPersist(next, exists ? "Testimonio actualizado" : "Testimonio agregado")) setEditing(null);
  };

  return (
    <AdminCard
      title={`Testimonios (${testimonials.length})`}
      action={
        <PrimaryButton
          className="px-3 py-2 text-[12px]"
          disabled={busy || testimonials.length >= MAX_TESTIMONIALS}
          onClick={() => setEditing({ id: `t-${Date.now()}`, ...EMPTY })}
        >
          <Plus size={14} /> Agregar testimonio
        </PrimaryButton>
      }
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block text-[12.5px] font-bold">
          Etiqueta superior
          <input value={headings.eyebrow} maxLength={120} onChange={(e) => onHeadingsChange({ eyebrow: e.target.value })} className={`${adminInput} mt-1.5`} />
        </label>
        <label className="block text-[12.5px] font-bold">
          Título de la sección
          <input value={headings.title} maxLength={200} onChange={(e) => onHeadingsChange({ title: e.target.value })} className={`${adminInput} mt-1.5`} />
        </label>
        <label className="block text-[12.5px] font-bold sm:col-span-2">
          Descripción
          <textarea value={headings.subtitle} maxLength={500} rows={2} onChange={(e) => onHeadingsChange({ subtitle: e.target.value })} className={`${adminInput} mt-1.5 resize-y`} />
        </label>
      </div>
      <p className="mt-2 text-[11.5px] text-[#66736a] dark:text-muted-foreground">
        Los textos de la sección se guardan con “Guardar cambios”. Los testimonios se guardan al instante.
      </p>

      {testimonials.length === 0 ? (
        <p className="mt-4 flex items-center gap-2 rounded-lg bg-[#faf8f1] p-4 text-[12.5px] text-[#475467] dark:bg-muted dark:text-muted-foreground">
          <MessageSquareQuote size={16} className="shrink-0 text-primary" />
          Aún no hay testimonios. La sección no se muestra en la tienda hasta que agregues y actives al menos uno.
        </p>
      ) : (
        <ul className="mt-4 divide-y divide-[#eef0ec] dark:divide-border">
          {testimonials.map((t) => (
            <li key={t.id} className={cn("flex items-start gap-3 py-3", t.active === false && "opacity-60")}>
              <div className="min-w-0 flex-1">
                <p className="text-[13px] font-bold">{t.contactName}</p>
                {[t.role, t.companyName, t.country].some(Boolean) ? (
                  <p className="text-[12px] text-[#66736a] dark:text-muted-foreground">{[t.role, t.companyName, t.country].filter(Boolean).join(" · ")}</p>
                ) : null}
                <p className="mt-1 line-clamp-2 text-[12.5px] text-[#475467] dark:text-gray-300">“{t.quote}”</p>
                <span className="mt-1 flex gap-0.5" aria-label={`${t.rating} de 5 estrellas`}>
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star key={i} size={12} className={i < t.rating ? "fill-[#fbbf24] text-[#fbbf24]" : "text-[#d1d5db]"} />
                  ))}
                </span>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                <AdminSwitch
                  checked={t.active !== false}
                  disabled={busy}
                  label={`Mostrar testimonio de ${t.contactName}`}
                  onChange={() => void onPersist(
                    testimonials.map((item) => (item.id === t.id ? { ...item, active: item.active === false } : item)),
                    t.active === false ? "Testimonio visible" : "Testimonio oculto",
                  )}
                />
                <button type="button" disabled={busy} onClick={() => setEditing(t)} aria-label={`Editar testimonio de ${t.contactName}`} className="rounded-md p-1.5 transition-colors hover:bg-[#f4f6f0] hover:text-primary disabled:opacity-50 dark:hover:bg-muted dark:hover:text-[#a6d7b2]">
                  <Pencil size={14} />
                </button>
                <button
                  type="button"
                  disabled={busy}
                  aria-label={`Eliminar testimonio de ${t.contactName}`}
                  onClick={() => confirm({
                    title: "Eliminar testimonio",
                    text: `¿Eliminar el testimonio de ${t.contactName}? Esta acción no se puede deshacer.`,
                    action: () => void onPersist(testimonials.filter(({ id }) => id !== t.id), "Testimonio eliminado"),
                  })}
                  className="rounded-md p-1.5 text-red-500 transition-colors hover:bg-red-50 disabled:opacity-50 dark:text-red-400 dark:hover:bg-red-950/40"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {editing ? (
        <TestimonioModal
          initial={editing}
          isNew={!testimonials.some(({ id }) => id === editing.id)}
          busy={busy}
          onClose={() => setEditing(null)}
          onSave={(item) => void upsert(item)}
        />
      ) : null}
      {dialog}
    </AdminCard>
  );
}

function TestimonioModal({
  initial,
  isNew,
  busy,
  onClose,
  onSave,
}: {
  initial: Testimonial;
  isNew: boolean;
  busy: boolean;
  onClose: () => void;
  onSave: (item: Testimonial) => void;
}) {
  const [item, setItem] = useState<Testimonial>({ ...initial, active: initial.active !== false });
  const set = <K extends keyof Testimonial>(key: K, value: Testimonial[K]) => setItem((current) => ({ ...current, [key]: value }));

  return (
    <AdminModal title={isNew ? "Nuevo testimonio" : "Editar testimonio"} onClose={() => { if (!busy) onClose(); }}>
      <form
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          onSave({
            ...item,
            contactName: item.contactName.trim(),
            quote: item.quote.trim(),
            role: item.role.trim(),
            companyName: item.companyName.trim(),
            companyLogo: item.companyLogo.trim(),
            country: item.country.trim(),
          });
        }}
      >
        <label className="block text-[12.5px] font-bold">
          Nombre del cliente *
          <input required maxLength={160} value={item.contactName} onChange={(e) => set("contactName", e.target.value)} placeholder="Ej. María Quispe" className={`${adminInput} mt-1.5`} />
        </label>
        <label className="block text-[12.5px] font-bold">
          Comentario *
          <textarea required maxLength={1000} rows={5} value={item.quote} onChange={(e) => set("quote", e.target.value)} placeholder="Lo que el cliente opina de AlpaRed" className={`${adminInput} mt-1.5 resize-y leading-relaxed`} />
        </label>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block text-[12.5px] font-bold">
            Cargo u ocupación
            <input maxLength={160} value={item.role} onChange={(e) => set("role", e.target.value)} placeholder="Ej. Criador de camélidos" className={`${adminInput} mt-1.5`} />
          </label>
          <label className="block text-[12.5px] font-bold">
            Empresa
            <input maxLength={160} value={item.companyName} onChange={(e) => set("companyName", e.target.value)} placeholder="Opcional" className={`${adminInput} mt-1.5`} />
          </label>
          <label className="block text-[12.5px] font-bold">
            País o ciudad
            <input maxLength={80} value={item.country} onChange={(e) => set("country", e.target.value)} className={`${adminInput} mt-1.5`} />
          </label>
          <fieldset>
            <legend className="text-[12.5px] font-bold">Calificación *</legend>
            <div className="mt-1.5 flex h-[42px] items-center gap-1" role="radiogroup" aria-label="Calificación">
              {[1, 2, 3, 4, 5].map((value) => (
                <button key={value} type="button" role="radio" aria-checked={item.rating === value} aria-label={`${value} estrellas`} onClick={() => set("rating", value)} className="rounded p-0.5">
                  <Star size={22} className={value <= item.rating ? "fill-[#fbbf24] text-[#fbbf24]" : "text-[#d1d5db]"} />
                </button>
              ))}
            </div>
          </fieldset>
        </div>
        <label className="block text-[12.5px] font-bold">
          Logo o foto (ruta pública o URL HTTPS)
          <input maxLength={1000} value={item.companyLogo} onChange={(e) => set("companyLogo", e.target.value)} placeholder="Opcional · si lo dejas vacío se muestran las iniciales" className={`${adminInput} mt-1.5`} />
        </label>
        <label className="flex items-center gap-2 text-[12.5px] font-bold">
          <input type="checkbox" checked={item.active !== false} onChange={(e) => set("active", e.target.checked)} className="h-4 w-4 accent-[#164b2d] dark:accent-[#78c895]" />
          Visible en la tienda
        </label>
        <div className="grid grid-cols-2 gap-2 pt-1">
          <GhostButton disabled={busy} onClick={onClose}>Cancelar</GhostButton>
          <PrimaryButton type="submit" disabled={busy}>{busy ? "Guardando…" : "Guardar"}</PrimaryButton>
        </div>
      </form>
    </AdminModal>
  );
}
