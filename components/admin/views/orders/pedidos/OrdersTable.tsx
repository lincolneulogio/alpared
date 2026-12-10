import { ChevronsUpDown } from "lucide-react";
import { flexRender, type Table } from "@tanstack/react-table";
import { AdminCard } from "@/components/admin";
import type { AccountOrder } from "@/lib/store/account-store";
import { cn } from "@/lib/utils";
import { Pager } from "../Pager";

interface OrdersTableProps {
  table: Table<AccountOrder>;
  total: number;
}

export function OrdersTable({ table, total }: OrdersTableProps) {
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

      <Pager
        pageIndex={table.getState().pagination.pageIndex}
        pageSize={table.getState().pagination.pageSize}
        total={total}
        noun="pedidos"
        onPageChange={(pageIndex) => table.setPageIndex(pageIndex)}
      />
    </AdminCard>
  );
}
