import { ChevronLeft, ChevronRight, ChevronsUpDown } from "lucide-react";
import { flexRender, type Table } from "@tanstack/react-table";
import { AdminCard } from "@/components/admin";
import type { AccountOrder } from "@/lib/store/account-store";
import { cn } from "@/lib/utils";

interface OrdersTableProps {
  table: Table<AccountOrder>;
  total: number;
  onPrevious: () => void;
  onNext: () => void;
}

const PAGE_BUTTON = "flex h-8 w-8 items-center justify-center rounded-md border border-[#e5e8e3] dark:border-border disabled:opacity-40";

export function OrdersTable({ table, total, onPrevious, onNext }: OrdersTableProps) {
  return (
    <AdminCard title={`Pedidos (${total})`}>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[820px] text-left text-[12.5px]">
          <thead>
            {table.getHeaderGroups().map((hg) => (
              <tr key={hg.id} className="text-[#66736a] dark:text-gray-300">
                {hg.headers.map((h) => (
                  <th
                    key={h.id}
                    scope="col"
                    className={cn("bg-[#faf8f1] px-3 py-2.5 font-semibold whitespace-nowrap first:rounded-l-lg last:rounded-r-lg dark:bg-muted", h.column.getCanSort() && "cursor-pointer select-none hover:text-primary")}
                    onClick={h.column.getToggleSortingHandler()}
                  >
                    <span className="inline-flex items-center gap-1">
                      {flexRender(h.column.columnDef.header, h.getContext())}
                      {h.column.getCanSort() ? <ChevronsUpDown size={12} className={h.column.getIsSorted() ? "text-primary" : "text-[#c9cfcb] dark:text-border"} /> : null}
                    </span>
                  </th>
                ))}
              </tr>
            ))}
          </thead>
          <tbody className="divide-y divide-[#eef0ec] dark:divide-border">
            {table.getRowModel().rows.map((row) => (
              <tr key={row.id}>
                {row.getVisibleCells().map((cell, i) => (
                  <td key={cell.id} className={cn("px-3 py-3", i === 5 && "text-right")}>
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {total === 0 ? <p className="py-8 text-center text-[13px] text-[#66736a] dark:text-gray-300">Sin resultados.</p> : null}

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-[12.5px] text-[#66736a] dark:text-gray-300">
          Página {table.getState().pagination.pageIndex + 1} de {Math.max(1, table.getPageCount())} · {total} pedidos
        </p>
        <div className="flex items-center gap-1.5">
          <button type="button" onClick={onPrevious} disabled={!table.getCanPreviousPage()} aria-label="Anterior" className={PAGE_BUTTON}>
            <ChevronLeft size={15} />
          </button>
          <button type="button" onClick={onNext} disabled={!table.getCanNextPage()} aria-label="Siguiente" className={PAGE_BUTTON}>
            <ChevronRight size={15} />
          </button>
        </div>
      </div>
    </AdminCard>
  );
}
