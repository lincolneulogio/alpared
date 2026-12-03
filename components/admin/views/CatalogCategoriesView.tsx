"use client";

import { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  FolderOpen,
  Pencil,
  Plus,
  Trash2,
  Upload,
} from "lucide-react";
import {
  AdminCard,
  AdminModal,
  AdminSwitch,
  GhostButton,
  PrimaryButton,
  adminInput,
} from "@/components/admin";
import { useUploadThing } from "@/lib/uploadthing";
import { optimizeImageToWebP } from "@/lib/images/optimize-image";

type Category = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  imageSrc: string;
  sortOrder: number;
  isActive: boolean;
  productCount: number;
};
type CategoryInput = {
  id?: string;
  name: string;
  description: string | null;
  imageSrc: string;
  sortOrder: number;
  isActive: boolean;
};

export function CatalogCategoriesView() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [modal, setModal] = useState<Category | "new" | null>(null);
  const [pendingDelete, setPendingDelete] = useState<Category | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function load() {
    setLoading(true);
    try {
      const response = await fetch("/api/admin/catalog/categories", {
        cache: "no-store",
      });
      const result = await response.json();
      if (!response.ok)
        throw new Error(result.error ?? "No se pudieron cargar las categorías");
      setCategories(result);
      setError("");
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "No se pudieron cargar las categorías",
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      if (params.get("action") === "new") {
        setModal("new");
      }
    }
  }, []);

  async function save(input: CategoryInput, isNew: boolean) {
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/admin/catalog/categories", {
        method: isNew ? "POST" : "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(input),
      });
      const result = await response.json();
      if (!response.ok)
        throw new Error(result.error ?? "No se pudo guardar la categoría");
      setModal(null);
      await load();
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "No se pudo guardar la categoría",
      );
    } finally {
      setBusy(false);
    }
  }

  async function toggle(category: Category) {
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/admin/catalog/categories", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ id: category.id, isActive: !category.isActive }),
      });
      const result = await response.json();
      if (!response.ok)
        throw new Error(result.error ?? "No se pudo actualizar la categoría");
      await load();
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "No se pudo actualizar la categoría",
      );
    } finally {
      setBusy(false);
    }
  }

  async function remove(category: Category) {
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/admin/catalog/categories", {
        method: "DELETE",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ id: category.id }),
      });
      const result = await response.json();
      if (!response.ok)
        throw new Error(result.error ?? "No se pudo eliminar la categoría");
      setPendingDelete(null);
      await load();
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "No se pudo eliminar la categoría",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <PrimaryButton
          onClick={() => {
            setError("");
            setModal("new");
          }}
        >
          <Plus size={15} /> Nueva categoría
        </PrimaryButton>
      </div>
      {error ? (
        <p
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300"
        >
          {error}
        </p>
      ) : null}
      {loading ? (
        <p className="py-8 text-center text-sm text-[#66736a] dark:text-muted-foreground">
          Cargando categorías…
        </p>
      ) : null}
      {!loading && !error && categories.length === 0 ? (
        <div className="flex flex-col items-center rounded-xl border border-dashed border-[#d9dfd6] bg-white px-6 py-12 text-center dark:border-border dark:bg-card">
          <span className="flex size-12 items-center justify-center rounded-full bg-[#eef3ec] text-[#164b2d] dark:bg-[#1b3427] dark:text-[#a6d7b2]">
            <FolderOpen size={22} aria-hidden />
          </span>
          <h3 className="mt-4 font-heading text-[15px] font-bold text-[#17251c] dark:text-foreground">
            Aún no hay categorías
          </h3>
          <p className="mt-1 max-w-sm text-[13px] text-[#66736a] dark:text-muted-foreground">
            Crea la primera categoría para organizar los artículos del
            catálogo.
          </p>
          <PrimaryButton
            className="mt-5"
            onClick={() => {
              setError("");
              setModal("new");
            }}
          >
            <Plus size={15} /> Crear categoría
          </PrimaryButton>
        </div>
      ) : null}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {categories.map((category) => (
          <AdminCard
            key={category.id}
            className={category.isActive ? "" : "opacity-60"}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-heading text-[16px] font-bold">
                  {category.name}
                </h3>
                <p className="mt-0.5 text-xs text-[#929b94]">
                  /{category.slug}
                </p>
              </div>
              <AdminSwitch
                checked={category.isActive}
                onChange={() => void toggle(category)}
                disabled={busy}
                label={`${category.isActive ? "Desactivar" : "Activar"} categoría ${category.name}`}
              />
            </div>
            {category.description ? (
              <p className="mt-2 text-[12px] text-[#66736a] dark:text-muted-foreground">
                {category.description}
              </p>
            ) : null}
            <p className="mt-3 text-[12.5px] text-[#66736a] dark:text-muted-foreground">
              <strong className="text-[#17251c] dark:text-foreground">
                {category.productCount}
              </strong>{" "}
              artículo{category.productCount === 1 ? "" : "s"} · Orden{" "}
              {category.sortOrder}
            </p>
            <div className="mt-4 flex items-center gap-2 border-t border-[#eef0ec] pt-3 dark:border-border">
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  setError("");
                  setModal(category);
                }}
                className="inline-flex min-h-10 flex-1 items-center justify-center gap-2 rounded-lg bg-[#eef3ec] px-3 text-[12.5px] font-bold text-[#164b2d] hover:bg-[#e2ebdf] disabled:opacity-50 dark:bg-[#1b3427] dark:text-[#a6d7b2]"
              >
                <Pencil size={14} /> Editar categoría
              </button>
              <button
                type="button"
                disabled={busy || category.productCount > 0}
                onClick={() => setPendingDelete(category)}
                title={
                  category.productCount > 0
                    ? "No se puede eliminar: tiene artículos asociados"
                    : "Eliminar categoría"
                }
                aria-label={`Eliminar categoría ${category.name}`}
                className="inline-flex size-10 shrink-0 items-center justify-center rounded-lg border border-red-200 bg-white text-red-600 transition-colors hover:border-red-300 hover:bg-red-50 hover:text-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500/40 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-red-200 disabled:hover:bg-white dark:border-red-500/30 dark:bg-transparent dark:text-red-400 dark:hover:border-red-500/50 dark:hover:bg-red-500/10 dark:hover:text-red-300 dark:disabled:hover:border-red-500/30 dark:disabled:hover:bg-transparent"
              >
                <Trash2 size={15} />
              </button>
            </div>
          </AdminCard>
        ))}
      </div>
      {modal ? (
        <CategoryModal
          key={modal === "new" ? "new" : modal.id}
          category={modal === "new" ? undefined : modal}
          busy={busy}
          onClose={() => setModal(null)}
          onSave={(input) => save(input, modal === "new")}
        />
      ) : null}
      {pendingDelete ? (
        <AdminModal
          title="Eliminar categoría"
          onClose={() => setPendingDelete(null)}
        >
          <div className="flex gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-red-50 text-red-600 dark:bg-red-500/15 dark:text-red-400">
              <AlertTriangle size={18} aria-hidden />
            </span>
            <p className="text-[13.5px] leading-relaxed text-[#475467] dark:text-muted-foreground">
              ¿Eliminar la categoría{" "}
              <strong className="text-[#17251c] dark:text-foreground">
                {pendingDelete.name}
              </strong>
              ? Esta acción no se puede deshacer.
            </p>
          </div>
          <div className="mt-5 grid grid-cols-2 gap-2">
            <GhostButton disabled={busy} onClick={() => setPendingDelete(null)}>
              Cancelar
            </GhostButton>
            <button
              type="button"
              disabled={busy}
              onClick={() => void remove(pendingDelete)}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-red-600 px-4 py-2.5 text-[13px] font-bold text-white transition-colors hover:bg-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500/50 focus-visible:ring-offset-2 disabled:opacity-50 dark:bg-red-600 dark:hover:bg-red-500 dark:focus-visible:ring-offset-card"
            >
              <Trash2 size={14} aria-hidden />
              {busy ? "Eliminando…" : "Eliminar"}
            </button>
          </div>
        </AdminModal>
      ) : null}
    </div>
  );
}

function CategoryModal({
  category,
  busy,
  onClose,
  onSave,
}: {
  category?: Category;
  busy: boolean;
  onClose: () => void;
  onSave: (input: CategoryInput) => void;
}) {
  const [name, setName] = useState(category?.name ?? "");
  const [description, setDescription] = useState(category?.description ?? "");
  const [imageSrc, setImageSrc] = useState(
    category?.imageSrc ?? "/images/auth-hero.jpg",
  );
  const [sortOrder, setSortOrder] = useState(category?.sortOrder ?? 0);
  const [isActive, setIsActive] = useState(category?.isActive ?? true);
  const [uploadError, setUploadError] = useState("");
  const imageInputRef = useRef<HTMLInputElement>(null);
  const categoryIdRef = useRef(category?.id ?? "");
  const ensureCategoryId = () => {
    if (!categoryIdRef.current)
      categoryIdRef.current = crypto.randomUUID().replaceAll("-", "");
    return categoryIdRef.current;
  };
  const [isOptimizing, setIsOptimizing] = useState(false);
  const { startUpload, isUploading } = useUploadThing("categoryImage", {
    onClientUploadComplete: (files) => {
      const uploadedImage = files.find((file) => file.ufsUrl)?.ufsUrl;
      if (uploadedImage) setImageSrc(uploadedImage);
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
      await startUpload([webpFile], { resourceId: ensureCategoryId() });
    } catch (cause) {
      setIsOptimizing(false);
      setUploadError(
        cause instanceof Error
          ? cause.message
          : "No se pudo procesar la imagen.",
      );
    }
  };

  return (
    <AdminModal
      title={category ? "Editar categoría" : "Nueva categoría"}
      onClose={onClose}
    >
      <form
        onSubmit={(event) => {
          event.preventDefault();
          onSave({
            id: ensureCategoryId(),
            name,
            description: description || null,
            imageSrc,
            sortOrder,
            isActive,
          });
        }}
        className="space-y-3"
      >
        <label className="block text-[12.5px] font-bold">
          Nombre *
          <input
            required
            maxLength={120}
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Ej. Ovinos o Camélidos"
            className={`${adminInput} mt-1.5`}
          />
        </label>
        <label className="block text-[12.5px] font-bold">
          Descripción
          <textarea
            maxLength={1000}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            rows={3}
            className={`${adminInput} mt-1.5 resize-y`}
          />
        </label>
        <div className="space-y-2">
          <label className="block text-[12.5px] font-bold">
            Imagen (sube un archivo o pega una URL)
            <input
              required
              maxLength={1000}
              value={imageSrc}
              onChange={(event) => setImageSrc(event.target.value)}
              className={`${adminInput} mt-1.5`}
            />
          </label>
          <input
            ref={imageInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/avif"
            aria-label="Seleccionar imagen de categoría"
            className="sr-only"
            disabled={busy || isUploading || isOptimizing}
            onChange={(event) => void uploadImage(event)}
          />
          <button
            type="button"
            disabled={busy || isUploading || isOptimizing}
            onClick={() => imageInputRef.current?.click()}
            className="inline-flex items-center gap-2 rounded-lg border border-[#dce3da] px-3 py-2 text-xs font-bold text-primary disabled:cursor-not-allowed disabled:opacity-60 dark:border-border"
          >
            <Upload size={14} />{" "}
            {isOptimizing
              ? "Optimizando a WebP…"
              : isUploading
                ? "Subiendo imagen…"
                : "Subir imagen"}
          </button>
          {uploadError ? (
            <p role="alert" className="text-xs text-red-700">
              {uploadError}
            </p>
          ) : null}
        </div>
        <div className="grid grid-cols-2 gap-3">
          <label className="block text-[12.5px] font-bold">
            Orden
            <input
              type="number"
              min="0"
              value={sortOrder}
              onChange={(event) => setSortOrder(Number(event.target.value))}
              className={`${adminInput} mt-1.5`}
            />
          </label>
          <label className="flex items-end gap-2 pb-2.5 text-[12.5px] font-bold">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(event) => setIsActive(event.target.checked)}
              className="h-4 w-4 accent-[#164b2d]"
            />{" "}
            Activa
          </label>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <GhostButton onClick={onClose} disabled={busy || isUploading}>
            Cancelar
          </GhostButton>
          <PrimaryButton type="submit" disabled={busy || isUploading}>
            {busy ? "Guardando…" : "Guardar"}
          </PrimaryButton>
        </div>
      </form>
    </AdminModal>
  );
}
