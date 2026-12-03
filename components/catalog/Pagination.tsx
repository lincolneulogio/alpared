"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

interface PaginationProps {
  page: number;
  totalPages: number;
  onChange: (page: number) => void;
}

/** Paginación reutilizable estilo `< 1 2 3 4 >`. */
export function Pagination({ page, totalPages, onChange }: PaginationProps) {
  if (totalPages <= 1) return null;

  const pages = Array.from({ length: totalPages }, (_, i) => i + 1);

  // Ventana de páginas para no desbordar en mobile: 1 … p-1 p p+1 … N
  const visiblePages = pages.filter((p) => {
    if (totalPages <= 7) return true;
    if (p === 1 || p === totalPages) return true;
    return Math.abs(p - page) <= 1;
  });

  return (
    <nav aria-label="Paginación del catálogo" className="mt-8 flex max-w-full flex-wrap items-center justify-center gap-1.5">
      <button
        type="button"
        onClick={() => onChange(page - 1)}
        disabled={page === 1}
        aria-label="Página anterior"
        className="flex h-8 w-8 items-center justify-center rounded-md border border-[#e5e8e3] bg-white text-[#344054] transition-colors hover:border-primary hover:text-primary disabled:cursor-not-allowed disabled:opacity-40 dark:bg-card dark:text-[#e8efe9] dark:border-[#304036] dark:hover:text-[#78c895]"
      >
        <ChevronLeft size={15} />
      </button>
      {visiblePages.map((p, i) => {
        const prev = visiblePages[i - 1];
        const showEllipsis = prev !== undefined && p - prev > 1;
        return (
          <span key={p} className="flex items-center gap-1.5">
            {showEllipsis ? <span aria-hidden className="px-0.5 text-[13px] text-[#929b94] dark:text-[#a4b0a7]">…</span> : null}
            <button
              type="button"
              onClick={() => onChange(p)}
              aria-label={`Ir a la página ${p}`}
              aria-current={p === page ? "page" : undefined}
              className={cn(
                "h-9 w-9 rounded-md text-[13px] font-semibold transition-colors sm:h-8 sm:w-8",
                p === page ? "bg-primary text-white" : "border border-[#e5e8e3] bg-white text-[#344054] hover:border-primary hover:text-primary dark:bg-card dark:text-[#e8efe9] dark:border-[#304036] dark:hover:text-[#78c895]"
              )}
            >
              {p}
            </button>
          </span>
        );
      })}
      <button
        type="button"
        onClick={() => onChange(page + 1)}
        disabled={page === totalPages}
        aria-label="Página siguiente"
        className="flex h-8 w-8 items-center justify-center rounded-md border border-[#e5e8e3] bg-white text-[#344054] transition-colors hover:border-primary hover:text-primary disabled:cursor-not-allowed disabled:opacity-40 dark:bg-card dark:text-[#e8efe9] dark:border-[#304036] dark:hover:text-[#78c895]"
      >
        <ChevronRight size={15} />
      </button>
    </nav>
  );
}
