import Image from "next/image";
import { Pencil, Trash2 } from "lucide-react";

import { AdminCard, AdminSwitch } from "@/components/admin";
import type { BannerItem } from "@/components/admin/data";
import { bannerSlotLabel } from "@/lib/site/banner-slots";

type Props = {
  banner: BannerItem;
  onToggle: () => void;
  onEdit: () => void;
  onDelete: () => void;
};

export function BannerCard({ banner: b, onToggle, onEdit, onDelete }: Props): React.JSX.Element {
  return (
    <AdminCard className="overflow-hidden !p-0 transition-shadow hover:shadow-lg dark:hover:shadow-black/20">
      <div className="relative aspect-[16/8] overflow-hidden bg-muted">
        <Image src={b.image} alt={b.name} fill unoptimized={b.image.startsWith("https://")} sizes="(min-width: 1280px) 33vw, (min-width: 768px) 50vw, 100vw" className="object-cover transition-transform duration-500 hover:scale-[1.03]" />
        <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/10 to-black/15" />
        <span className="absolute top-3 right-3 inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-black/45 px-2.5 py-1 text-[10.5px] font-semibold text-white backdrop-blur-md">
          <span className={`size-1.5 rounded-full ${b.active ? "bg-emerald-400" : "bg-gray-400"}`} />
          {b.active ? "Activo" : "Inactivo"}
        </span>
        <span className="absolute bottom-3 left-3 rounded-md bg-black/45 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-md">
          {bannerSlotLabel(b.location)} <span className="mx-1 text-white/50">·</span> Orden {b.order}
        </span>
      </div>
      <div className="p-4">
        <div className="flex items-center justify-between gap-3">
          <h3 className="min-w-0 truncate font-heading text-[15px] font-bold">{b.name}</h3>
          <AdminSwitch checked={b.active} onChange={onToggle} label={`Activar banner ${b.name}`} />
        </div>
        <div className="mt-4 flex items-center gap-2 border-t border-[#eef0ec] pt-3 dark:border-border">
          <button
            type="button"
            onClick={onEdit}
            className="inline-flex min-h-10 flex-1 items-center justify-center gap-2 rounded-lg bg-[#eef3ec] px-3 text-[12.5px] font-bold text-[#164b2d] transition-colors hover:bg-[#e2ebdf] dark:bg-[#1b3427] dark:text-[#a6d7b2] dark:hover:bg-[#254432]"
          >
            <Pencil size={14} strokeWidth={2.2} /> Editar banner
          </button>
          <button
            type="button"
            onClick={onDelete}
            aria-label={`Eliminar banner ${b.name}`}
            title="Eliminar banner"
            className="inline-flex size-10 shrink-0 items-center justify-center rounded-lg border border-red-200 text-red-600 transition-colors hover:border-red-300 hover:bg-red-50 dark:border-red-900/60 dark:text-red-400 dark:hover:border-red-800 dark:hover:bg-red-950/30"
          >
            <Trash2 size={15} strokeWidth={2} />
          </button>
        </div>
      </div>
    </AdminCard>
  );
}
