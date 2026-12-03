"use client";

import { useState } from "react";
import { MessageSquareQuote, Plus } from "lucide-react";

import { AdminCard, PrimaryButton, useConfirm } from "@/components/admin";
import type { Testimonial } from "@/lib/site/types";
import { TextAreaField, TextField } from "@/components/admin/ui/fields";
import { TestimonioModal } from "./site/TestimonioModal";
import { TestimonioRow } from "./site/TestimonioRow";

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

type Props = {
  headings: Headings;
  onHeadingsChange: (patch: Partial<Headings>) => void;
  testimonials: Testimonial[];
  onPersist: (next: Testimonial[], message: string) => Promise<boolean>;
  busy: boolean;
};

export function TestimoniosEditor({ headings, onHeadingsChange, testimonials, onPersist, busy }: Props): React.JSX.Element {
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
        <TextField label="Etiqueta superior" value={headings.eyebrow} maxLength={120} onChange={(e) => onHeadingsChange({ eyebrow: e.target.value })} />
        <TextField label="Título de la sección" value={headings.title} maxLength={200} onChange={(e) => onHeadingsChange({ title: e.target.value })} />
        <TextAreaField labelClassName="sm:col-span-2" label="Descripción" value={headings.subtitle} maxLength={500} rows={2} onChange={(e) => onHeadingsChange({ subtitle: e.target.value })} className="resize-y" />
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
            <TestimonioRow
              key={t.id}
              testimonial={t}
              busy={busy}
              onEdit={() => setEditing(t)}
              onToggle={() => void onPersist(
                testimonials.map((item) => (item.id === t.id ? { ...item, active: item.active === false } : item)),
                t.active === false ? "Testimonio visible" : "Testimonio oculto",
              )}
              onDelete={() => confirm({
                title: "Eliminar testimonio",
                text: `¿Eliminar el testimonio de ${t.contactName}? Esta acción no se puede deshacer.`,
                action: () => void onPersist(testimonials.filter(({ id }) => id !== t.id), "Testimonio eliminado"),
              })}
            />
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
