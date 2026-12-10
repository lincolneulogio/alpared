import { ChevronLeft, ChevronRight } from "lucide-react";

const PAGE_BUTTON = "flex h-8 w-8 items-center justify-center rounded-md border border-[#e5e8e3] dark:border-border disabled:opacity-40";

interface PagerProps {
  /** Índice base 0. */
  pageIndex: number;
  pageSize: number;
  total: number;
  noun: string;
  onPageChange: (pageIndex: number) => void;
}

/** Pie de paginación de los listados de pedidos del panel. */
export function Pager({ pageIndex, pageSize, total, noun, onPageChange }: PagerProps) {
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  return (
    <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
      <p className="text-[12.5px] text-[#66736a] dark:text-gray-300">
        Página {Math.min(pageIndex + 1, pageCount)} de {pageCount} · {total} {noun}
      </p>
      <div className="flex items-center gap-1.5">
        <button type="button" onClick={() => onPageChange(pageIndex - 1)} disabled={pageIndex <= 0} aria-label="Página anterior" className={PAGE_BUTTON}>
          <ChevronLeft size={15} />
        </button>
        <button type="button" onClick={() => onPageChange(pageIndex + 1)} disabled={pageIndex + 1 >= pageCount} aria-label="Página siguiente" className={PAGE_BUTTON}>
          <ChevronRight size={15} />
        </button>
      </div>
    </div>
  );
}
