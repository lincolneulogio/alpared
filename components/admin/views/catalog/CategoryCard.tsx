import { Pencil, Trash2 } from "lucide-react";
import { AdminCard, AdminSwitch } from "@/components/admin";
import type { CategoryRow } from "./types";

type CategoryCardProps = {
  category: CategoryRow;
  busy: boolean;
  onToggle: () => void;
  onEdit: () => void;
  onDelete: () => void;
};

export function CategoryCard({ category, busy, onToggle, onEdit, onDelete }: CategoryCardProps) {
  return (
    <AdminCard className={category.isActive ? "" : "opacity-60"}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="font-heading text-[16px] font-bold">{category.name}</h3>
          <p className="mt-0.5 text-xs text-[#929b94]">/{category.slug}</p>
        </div>
        <AdminSwitch
          checked={category.isActive}
          onChange={onToggle}
          disabled={busy}
          label={`${category.isActive ? "Desactivar" : "Activar"} categoría ${category.name}`}
        />
      </div>
      {category.description ? (
        <p className="mt-2 text-[12px] text-[#66736a] dark:text-muted-foreground">{category.description}</p>
      ) : null}
      <p className="mt-3 text-[12.5px] text-[#66736a] dark:text-muted-foreground">
        <strong className="text-[#17251c] dark:text-foreground">{category.productCount}</strong>{" "}
        artículo{category.productCount === 1 ? "" : "s"} · Orden {category.sortOrder}
      </p>
      <div className="mt-4 flex items-center gap-2 border-t border-[#eef0ec] pt-3 dark:border-border">
        <button
          type="button"
          disabled={busy}
          onClick={onEdit}
          className="inline-flex min-h-10 flex-1 items-center justify-center gap-2 rounded-lg bg-[#eef3ec] px-3 text-[12.5px] font-bold text-[#164b2d] hover:bg-[#e2ebdf] disabled:opacity-50 dark:bg-[#1b3427] dark:text-[#a6d7b2]"
        >
          <Pencil size={14} /> Editar categoría
        </button>
        <button
          type="button"
          disabled={busy || category.productCount > 0}
          onClick={onDelete}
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
  );
}
