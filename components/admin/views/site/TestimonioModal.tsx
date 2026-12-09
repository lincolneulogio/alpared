import { useState } from "react";
import { Star } from "lucide-react";

import { AdminModal } from "@/components/admin";
import type { Testimonial } from "@/lib/site/types";
import { CheckboxField, TextAreaField, TextField } from "@/components/admin/ui/fields";
import { ImageUploadField } from "@/components/admin/ui/ImageUploadField";
import { ModalActions } from "./ModalActions";

type Props = {
  initial: Testimonial;
  isNew: boolean;
  busy: boolean;
  onClose: () => void;
  onSave: (item: Testimonial) => void;
};

export function TestimonioModal({ initial, isNew, busy, onClose, onSave }: Props): React.JSX.Element {
  const [item, setItem] = useState<Testimonial>({ ...initial, active: initial.active !== false });
  const [uploading, setUploading] = useState(false);
  const set = <K extends keyof Testimonial>(key: K, value: Testimonial[K]) => setItem((current) => ({ ...current, [key]: value }));

  return (
    <AdminModal title={isNew ? "Nuevo testimonio" : "Editar testimonio"} onClose={() => { if (!busy && !uploading) onClose(); }}>
      <form noValidate
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          // El modal vive dentro del formulario de Contenido web: sin esto, guardar
          // un testimonio también dispararía "Guardar cambios" de toda la página.
          e.stopPropagation();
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
        <TextField label="Nombre del cliente *" maxLength={160} value={item.contactName} onChange={(e) => set("contactName", e.target.value)} placeholder="Ej. María Quispe" />
        <TextAreaField label="Comentario *" maxLength={1000} rows={5} value={item.quote} onChange={(e) => set("quote", e.target.value)} placeholder="Lo que el cliente opina de AlpaRed" className="resize-y leading-relaxed" />
        <div className="grid gap-3 sm:grid-cols-2">
          <TextField label="Cargo u ocupación" maxLength={160} value={item.role} onChange={(e) => set("role", e.target.value)} placeholder="Ej. Criador de camélidos" />
          <TextField label="Empresa" maxLength={160} value={item.companyName} onChange={(e) => set("companyName", e.target.value)} placeholder="Opcional" />
          <TextField label="País o ciudad" maxLength={80} value={item.country} onChange={(e) => set("country", e.target.value)} />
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
        <ImageUploadField
          label="Foto o logo"
          hint="Opcional. Si no subes una imagen, se muestran las iniciales del cliente."
          value={item.companyLogo}
          onChange={(url) => set("companyLogo", url)}
          endpoint="siteImage"
          resourceId={() => `testimonials-${item.id.replace(/[^a-zA-Z0-9_-]/g, "")}`}
          disabled={busy}
          onBusyChange={setUploading}
        />
        <CheckboxField label="Visible en la tienda" checked={item.active !== false} onChange={(e) => set("active", e.target.checked)} />
        <ModalActions className="pt-1" onCancel={onClose} cancelDisabled={busy || uploading} disabled={busy || uploading} busy={busy} />
      </form>
    </AdminModal>
  );
}
