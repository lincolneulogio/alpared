"use client";

import { useEffect, useState } from "react";
import { Plus } from "lucide-react";
import { PrimaryButton } from "@/components/admin";
import { CategoriesEmptyState } from "@/components/admin/views/catalog/CategoriesEmptyState";
import { CategoryCard } from "@/components/admin/views/catalog/CategoryCard";
import { CategoryDeleteModal } from "@/components/admin/views/catalog/CategoryDeleteModal";
import { CategoryModal } from "@/components/admin/views/catalog/CategoryModal";
import { ErrorAlert } from "@/components/admin/views/catalog/ErrorAlert";
import type { CategoryRow } from "@/components/admin/views/catalog/types";
import { useCategories } from "@/components/admin/views/catalog/useCategories";

export function CatalogCategoriesView() {
  const { categories, loading, busy, error, setError, save, toggle, remove } = useCategories();
  const [modal, setModal] = useState<CategoryRow | "new" | null>(null);
  const [pendingDelete, setPendingDelete] = useState<CategoryRow | null>(null);

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("action") === "new") setModal("new");
  }, []);

  const openModal = (target: CategoryRow | "new") => {
    setError("");
    setModal(target);
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <PrimaryButton onClick={() => openModal("new")}>
          <Plus size={15} /> Nueva categoría
        </PrimaryButton>
      </div>
      {error ? <ErrorAlert adaptiveTheme>{error}</ErrorAlert> : null}
      {loading ? (
        <p className="py-8 text-center text-sm text-[#66736a] dark:text-muted-foreground">
          Cargando categorías…
        </p>
      ) : null}
      {!loading && !error && categories.length === 0 ? (
        <CategoriesEmptyState onCreate={() => openModal("new")} />
      ) : null}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {categories.map((category) => (
          <CategoryCard
            key={category.id}
            category={category}
            busy={busy}
            onToggle={() => void toggle(category)}
            onEdit={() => openModal(category)}
            onDelete={() => setPendingDelete(category)}
          />
        ))}
      </div>
      {modal ? (
        <CategoryModal
          key={modal === "new" ? "new" : modal.id}
          category={modal === "new" ? undefined : modal}
          busy={busy}
          onClose={() => setModal(null)}
          onSave={(input) => save(input, modal === "new", () => setModal(null))}
        />
      ) : null}
      {pendingDelete ? (
        <CategoryDeleteModal
          category={pendingDelete}
          busy={busy}
          onClose={() => setPendingDelete(null)}
          onConfirm={() => void remove(pendingDelete, () => setPendingDelete(null))}
        />
      ) : null}
    </div>
  );
}
