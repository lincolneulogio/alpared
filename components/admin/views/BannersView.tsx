"use client";

import { useState } from "react";
import { Plus } from "lucide-react";

import { PrimaryButton } from "@/components/admin";
import type { BannerItem } from "@/components/admin/data";
import { useAdminSite } from "@/lib/site/use-site";
import { BannerCard } from "./site/BannerCard";
import { BannerModal } from "./site/BannerModal";
import { useToastAction } from "./system/useToastAction";

export function BannersView(): React.JSX.Element {
  const { banners = [], saveBanner, removeBanner, isLoading, error } = useAdminSite();
  const [modal, setModal] = useState<null | { banner?: BannerItem }>(null);
  const { busy: saving, run } = useToastAction();

  const sorted = [...banners].sort((a, b) => a.order - b.order);

  const persistBanner = async (banner: BannerItem, isNew = false) => {
    if (await run(() => saveBanner({ banner, isNew }), "Banner guardado", "No se pudo guardar el banner")) setModal(null);
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <PrimaryButton onClick={() => setModal({})} disabled={isLoading || Boolean(error)}>
          <Plus size={15} /> Nuevo banner
        </PrimaryButton>
      </div>

      {isLoading ? <p role="status" className="text-sm text-[#66736a]">Cargando banners…</p> : null}
      {error ? <p role="alert" className="text-sm text-red-700">No se pudieron cargar los banners. Recarga el panel e inténtalo de nuevo.</p> : null}
      {!isLoading && !error && sorted.length === 0 ? <p className="rounded-xl bg-white p-5 text-sm text-[#66736a] shadow-sm">No hay banners guardados todavía.</p> : null}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {sorted.map((b) => (
          <BannerCard
            key={b.id}
            banner={b}
            onToggle={() => void persistBanner({ ...b, active: !b.active })}
            onEdit={() => setModal({ banner: b })}
            onDelete={() => void run(() => removeBanner(b.id), "Banner eliminado", "No se pudo eliminar el banner")}
          />
        ))}
      </div>

      {modal ? (
        <BannerModal
          key={modal.banner?.id ?? "new"}
          initial={modal.banner}
          onClose={() => setModal(null)}
          busy={saving}
          onSave={(banner) => void persistBanner(banner, !modal.banner)}
        />
      ) : null}
    </div>
  );
}
