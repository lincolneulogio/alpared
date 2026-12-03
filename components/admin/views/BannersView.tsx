"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { Pencil, Plus, Trash2, Upload } from "lucide-react";
import {
  AdminCard,
  AdminModal,
  AdminSwitch,
  GhostButton,
  PrimaryButton,
  adminInput,
  type AdminBase,
} from "@/components/admin";
import type { BannerItem } from "@/components/admin/data";
import { toast } from "sonner";
import { useAdminSite } from "@/lib/site/use-site";
import { useUploadThing } from "@/lib/uploadthing";
import { optimizeImageToWebP } from "@/lib/images/optimize-image";
import { BANNER_SLOTS, bannerSlotLabel } from "@/lib/site/banner-slots";

export function BannersView({ base }: { base: AdminBase }) {
  void base;
  const { banners = [], saveBanner, removeBanner, isLoading, error } = useAdminSite();
  const [modal, setModal] = useState<null | { banner?: BannerItem }>(null);
  const [saving, setSaving] = useState(false);

  const sorted = [...banners].sort((a, b) => a.order - b.order);

  const persistBanner = async (banner: BannerItem, isNew = false) => {
    setSaving(true);
    try {
      await saveBanner({ banner, isNew });
      toast.success("Banner guardado");
      setModal(null);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "No se pudo guardar el banner");
    } finally {
      setSaving(false);
    }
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
          <AdminCard key={b.id} className="overflow-hidden !p-0 transition-shadow hover:shadow-lg dark:hover:shadow-black/20">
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
                <AdminSwitch
                  checked={b.active}
                  onChange={() => void persistBanner({ ...b, active: !b.active })}
                  label={`Activar banner ${b.name}`}
                />
              </div>
              <div className="mt-4 flex items-center gap-2 border-t border-[#eef0ec] pt-3 dark:border-border">
                <button
                  type="button"
                  onClick={() => setModal({ banner: b })}
                  className="inline-flex min-h-10 flex-1 items-center justify-center gap-2 rounded-lg bg-[#eef3ec] px-3 text-[12.5px] font-bold text-[#164b2d] transition-colors hover:bg-[#e2ebdf] dark:bg-[#1b3427] dark:text-[#a6d7b2] dark:hover:bg-[#254432]"
                >
                  <Pencil size={14} strokeWidth={2.2} /> Editar banner
                </button>
                <button
                  type="button"
                  onClick={() => void removeBanner(b.id).then(() => toast.success("Banner eliminado")).catch((error: unknown) => toast.error(error instanceof Error ? error.message : "No se pudo eliminar el banner"))}
                  aria-label={`Eliminar banner ${b.name}`}
                  title="Eliminar banner"
                  className="inline-flex size-10 shrink-0 items-center justify-center rounded-lg border border-red-200 text-red-600 transition-colors hover:border-red-300 hover:bg-red-50 dark:border-red-900/60 dark:text-red-400 dark:hover:border-red-800 dark:hover:bg-red-950/30"
                >
                  <Trash2 size={15} strokeWidth={2} />
                </button>
              </div>
            </div>
          </AdminCard>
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

function BannerModal({ initial, onClose, onSave, busy }: { initial?: BannerItem; onClose: () => void; onSave: (banner: BannerItem) => void; busy: boolean }) {
  const [name, setName] = useState(initial?.name ?? "");
  const [location, setLocation] = useState(initial?.location ?? "Inicio");
  const [order, setOrder] = useState(initial?.order ?? 4);
  const [image, setImage] = useState(initial?.image ?? "/images/auth-hero.jpg");
  const [active, setActive] = useState(initial?.active ?? true);
  const [uploadError, setUploadError] = useState("");
  const imageInputRef = useRef<HTMLInputElement>(null);
  const bannerIdRef = useRef(initial?.id ?? "");
  const ensureBannerId = () => {
    if (!bannerIdRef.current) bannerIdRef.current = crypto.randomUUID().replaceAll("-", "");
    return bannerIdRef.current;
  };
  const [isOptimizing, setIsOptimizing] = useState(false);
  const { startUpload, isUploading } = useUploadThing("bannerImage", {
    onClientUploadComplete: (files) => {
      const uploadedImage = files.find((file) => file.ufsUrl)?.ufsUrl;
      if (uploadedImage) setImage(uploadedImage);
      setUploadError("");
    },
    onUploadError: (error) => setUploadError(error.message),
  });
  const uploadImage = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const input = event.currentTarget;
    const file = input.files?.[0];
    input.value = "";
    if (!file) return;
    setUploadError("");
    setIsOptimizing(true);
    try {
      const webpFile = await optimizeImageToWebP(file, { quality: 0.88 });
      setIsOptimizing(false);
      await startUpload([webpFile], { resourceId: ensureBannerId() });
    } catch (cause) {
      setIsOptimizing(false);
      setUploadError(cause instanceof Error ? cause.message : "No se pudo procesar la imagen.");
    }
  };

  return (
    <AdminModal title={initial ? "Editar banner" : "Nuevo banner"} onClose={onClose}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onSave({ id: ensureBannerId(), name: name.trim() || "Sin nombre", location, image: image.trim(), order, active });
        }}
        className="space-y-3"
      >
        <label className="block text-[12.5px] font-bold">
          Nombre *
          <input required value={name} onChange={(e) => setName(e.target.value)} className={`${adminInput} mt-1.5`} />
        </label>
        <div className="grid grid-cols-[1fr_96px] gap-3">
          <label className="block text-[12.5px] font-bold">
            Dónde se muestra
            <select value={location} onChange={(e) => setLocation(e.target.value)} className={`${adminInput} mt-1.5`}>
              {[...new Set(BANNER_SLOTS.map((slot) => slot.group))].map((group) => (
                <optgroup key={group} label={group}>
                  {BANNER_SLOTS.filter((slot) => slot.group === group).map((slot) => (
                    <option key={slot.id} value={slot.id}>{slot.label}</option>
                  ))}
                </optgroup>
              ))}
            </select>
          </label>
          <label className="block text-[12.5px] font-bold">
            Orden
            <input type="number" min={1} value={order} onChange={(e) => setOrder(Number(e.target.value))} className={`${adminInput} mt-1.5`} />
          </label>
        </div>
        <p className="-mt-1 text-[11.5px] leading-snug text-[#66736a] dark:text-[#a4b0a7]">
          Cada sección tiene su propia imagen. Solo la portada de Inicio rota varios banners activos; en las demás se usa el activo con menor orden.
        </p>
        <div className="space-y-2">
          <label className="block text-[12.5px] font-bold">
            Imagen (sube un archivo o pega una URL) *
            <input required value={image} onChange={(e) => setImage(e.target.value)} placeholder="/images/banner.jpg" className={`${adminInput} mt-1.5`} />
          </label>
          <input ref={imageInputRef} type="file" accept="image/png,image/jpeg,image/webp,image/avif" aria-label="Seleccionar imagen de banner" className="sr-only" disabled={busy || isUploading || isOptimizing} onChange={(event) => void uploadImage(event)} />
          <button type="button" disabled={busy || isUploading || isOptimizing} onClick={() => imageInputRef.current?.click()} className="inline-flex items-center gap-2 rounded-lg border border-[#dce3da] px-3 py-2 text-xs font-bold text-primary disabled:cursor-not-allowed disabled:opacity-60 dark:border-border">
            <Upload size={14} /> {isOptimizing ? "Optimizando a WebP…" : isUploading ? "Subiendo imagen…" : "Subir imagen"}
          </button>
          {uploadError ? <p role="alert" className="text-xs text-red-700">{uploadError}</p> : null}
        </div>
        <label className="flex items-center gap-2 text-[12.5px] font-bold">
          <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} className="h-4 w-4 accent-[#164b2d] dark:accent-[#78c895]" />
          Banner activo
        </label>
        <div className="grid grid-cols-2 gap-2">
          <GhostButton onClick={onClose} disabled={busy || isUploading}>Cancelar</GhostButton>
          <PrimaryButton type="submit" disabled={busy || isUploading}> {busy ? "Guardando…" : "Guardar"}</PrimaryButton>
        </div>
      </form>
    </AdminModal>
  );
}
