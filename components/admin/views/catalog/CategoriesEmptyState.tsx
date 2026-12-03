import { FolderOpen, Plus } from "lucide-react";
import { PrimaryButton } from "@/components/admin";

export function CategoriesEmptyState({ onCreate }: { onCreate: () => void }) {
  return (
    <div className="flex flex-col items-center rounded-xl border border-dashed border-[#d9dfd6] bg-white px-6 py-12 text-center dark:border-border dark:bg-card">
      <span className="flex size-12 items-center justify-center rounded-full bg-[#eef3ec] text-[#164b2d] dark:bg-[#1b3427] dark:text-[#a6d7b2]">
        <FolderOpen size={22} aria-hidden />
      </span>
      <h3 className="mt-4 font-heading text-[15px] font-bold text-[#17251c] dark:text-foreground">
        Aún no hay categorías
      </h3>
      <p className="mt-1 max-w-sm text-[13px] text-[#66736a] dark:text-muted-foreground">
        Crea la primera categoría para organizar los artículos del catálogo.
      </p>
      <PrimaryButton className="mt-5" onClick={onCreate}>
        <Plus size={15} /> Crear categoría
      </PrimaryButton>
    </div>
  );
}
