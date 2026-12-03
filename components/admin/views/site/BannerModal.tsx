import { useRef, useState } from "react";
import { Upload } from "lucide-react";

import { AdminModal } from "@/components/admin";
import type { BannerItem } from "@/components/admin/data";
import { BANNER_SLOTS } from "@/lib/site/banner-slots";
import { CheckboxField, SelectField, TextField } from "@/components/admin/ui/fields";
import { ModalActions } from "./ModalActions";
import { useBannerImageUpload } from "./useBannerImageUpload";

type Props = {
  initial?: BannerItem;
  onClose: () => void;
  onSave: (banner: BannerItem) => void;
  busy: boolean;
};

const SLOT_GROUPS = [...new Set(BANNER_SLOTS.map((slot) => slot.group))];

export function BannerModal({ initial, onClose, onSave, busy }: Props): React.JSX.Element {
  const [name, setName] = useState(initial?.name ?? "");
  const [location, setLocation] = useState(initial?.location ?? "Inicio");
  const [order, setOrder] = useState(initial?.order ?? 4);
  const [image, setImage] = useState(initial?.image ?? "/images/auth-hero.jpg");
  const [active, setActive] = useState(initial?.active ?? true);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const { uploadError, isOptimizing, isUploading, uploadImage, ensureBannerId } = useBannerImageUpload(initial?.id ?? "", setImage);

  return (
    <AdminModal title={initial ? "Editar banner" : "Nuevo banner"} onClose={onClose}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onSave({ id: ensureBannerId(), name: name.trim() || "Sin nombre", location, image: image.trim(), order, active });
        }}
        className="space-y-3"
      >
        <TextField label="Nombre *" required value={name} onChange={(e) => setName(e.target.value)} />
        <div className="grid grid-cols-[1fr_96px] gap-3">
          <SelectField label="Dónde se muestra" value={location} onChange={(e) => setLocation(e.target.value)}>
            {SLOT_GROUPS.map((group) => (
              <optgroup key={group} label={group}>
                {BANNER_SLOTS.filter((slot) => slot.group === group).map((slot) => (
                  <option key={slot.id} value={slot.id}>{slot.label}</option>
                ))}
              </optgroup>
            ))}
          </SelectField>
          <TextField label="Orden" type="number" min={1} value={order} onChange={(e) => setOrder(Number(e.target.value))} />
        </div>
        <p className="-mt-1 text-[11.5px] leading-snug text-[#66736a] dark:text-[#a4b0a7]">
          Cada sección tiene su propia imagen. Solo la portada de Inicio rota varios banners activos; en las demás se usa el activo con menor orden.
        </p>
        <div className="space-y-2">
          <TextField label="Imagen (sube un archivo o pega una URL) *" required value={image} onChange={(e) => setImage(e.target.value)} placeholder="/images/banner.jpg" />
          <input ref={imageInputRef} type="file" accept="image/png,image/jpeg,image/webp,image/avif" aria-label="Seleccionar imagen de banner" className="sr-only" disabled={busy || isUploading || isOptimizing} onChange={(event) => void uploadImage(event)} />
          <button type="button" disabled={busy || isUploading || isOptimizing} onClick={() => imageInputRef.current?.click()} className="inline-flex items-center gap-2 rounded-lg border border-[#dce3da] px-3 py-2 text-xs font-bold text-primary disabled:cursor-not-allowed disabled:opacity-60 dark:border-border">
            <Upload size={14} /> {isOptimizing ? "Optimizando a WebP…" : isUploading ? "Subiendo imagen…" : "Subir imagen"}
          </button>
          {uploadError ? <p role="alert" className="text-xs text-red-700">{uploadError}</p> : null}
        </div>
        <CheckboxField label="Banner activo" checked={active} onChange={(e) => setActive(e.target.checked)} />
        <ModalActions onCancel={onClose} cancelDisabled={busy || isUploading} disabled={busy || isUploading} busy={busy} />
      </form>
    </AdminModal>
  );
}
