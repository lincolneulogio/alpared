"use client";

import { useMemo } from "react";
import Link from "next/link";
import { ArrowRight, ChevronDown, ChevronLeft, ChevronRight, ChevronsUpDown, Download } from "lucide-react";
import { OrderStatusSelect } from "@/components/admin/OrderStatusSelect";
import {
  flexRender,
  getCoreRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type SortingState,
} from "@tanstack/react-table";
import {
  useQueryState,
  parseAsString,
  parseAsStringEnum,
  parseAsInteger,
} from "nuqs";
import { formatPEN } from "@/components/cart/CartContext";
import {
  AdminCard,
  AdminSearch,
  GhostButton,
  type AdminBase,
} from "@/components/admin";
import { StatusBadge, useAccount } from "@/components/cuenta";
import type { AccountOrder } from "@/lib/store/account-store";
import { ORDER_STATUS_META } from "@/components/cuenta/data";
import { downloadExcel } from "@/components/admin/excel";
import { cn } from "@/lib/utils";

const ORDER_STATUSES: AccountOrder["status"][] = ["pendiente", "confirmado", "preparando", "en-camino", "entregado", "cancelado"];

const EMPTY_SORTING: SortingState = [];

/*
 * Parser definido fuera del componente: nuqs compara el `defaultValue` por
 * identidad; si se creara un `[]` nuevo en cada render, `sorting` y `setSorting`
 * cambiarían en cada render y forzarían recomputar la tabla constantemente.
 */
const SORTING_PARSER = {
  parse: (value: string): SortingState => {
    try {
      const parsed: unknown = JSON.parse(value);
      return Array.isArray(parsed) ? (parsed as SortingState) : EMPTY_SORTING;
    } catch {
      return EMPTY_SORTING;
    }
  },
  serialize: (value: SortingState) => JSON.stringify(value),
  eq: (a: SortingState, b: SortingState) => JSON.stringify(a) === JSON.stringify(b),
  defaultValue: EMPTY_SORTING,
};

export function PedidosView({ base }: { base: AdminBase }) {
  const { orders } = useAccount();

  /* ─── nuqs: filtros en URL (?q=&estado=&page=) ───────────── */
  const [query, setQuery] = useQueryState("q", parseAsString.withDefault(""));
  const [department, setDepartment] = useQueryState("departamento", parseAsString.withDefault(""));
  const [province, setProvince] = useQueryState("provincia", parseAsString.withDefault(""));
  const [district, setDistrict] = useQueryState("distrito", parseAsString.withDefault(""));
  const [status, setStatus] = useQueryState(
    "estado",
    parseAsStringEnum<"todos" | AccountOrder["status"]>(["todos", ...ORDER_STATUSES]).withDefault("todos")
  );
  const [pageIndex, setPageIndex] = useQueryState("page", parseAsInteger.withDefault(0));
  const [sorting, setSorting] = useQueryState("sort", SORTING_PARSER);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return orders.filter((o) => {
      if (status !== "todos" && o.status !== status) return false;
      if (department && (o.shippingDepartment ?? "") !== department) return false;
      if (province && (o.shippingProvince ?? "") !== province) return false;
      if (district && (o.shippingDistrict ?? "") !== district) return false;
      if (q && !`${o.id} ${o.number} ${o.buyerName} ${o.shippingDepartment ?? ""} ${o.shippingProvince ?? ""} ${o.shippingDistrict ?? ""}`.toLowerCase().includes(q.replace("#", ""))) return false;
      return true;
    });
  }, [orders, query, status, department, province, district]);

  const columns = useMemo<ColumnDef<AccountOrder>[]>(
    () => [
      {
        accessorKey: "id",
        header: "Pedido",
        cell: ({ row }) => <span className="whitespace-nowrap">{row.original.number}</span>,
      },
      {
        accessorKey: "buyerName",
        header: "Cliente",
        cell: ({ row }) => row.original.buyerName,
      },
      {
        accessorKey: "total",
        header: "Total",
        cell: ({ row }) => <span className="whitespace-nowrap">{formatPEN(row.original.total)}</span>,
      },
      {
        accessorKey: "status",
        header: "Estado",
        cell: ({ row }) => <StatusBadge status={row.original.status} />,
      },
      {
        id: "cambiar",
        header: "Cambiar estado",
        enableSorting: false,
        cell: ({ row }) => <OrderStatusSelect order={row.original} base={base} />,
      },
      {
        id: "detalle",
        header: "",
        enableSorting: false,
        cell: ({ row }) => (
          <Link
            href={`${base}/pedidos/${row.original.id}`}
            aria-label={`Ver pedido ${row.original.number}`}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#d5e3d8] bg-[#f3f7f3] px-3 py-2 text-[12px] font-bold text-[#164b2d] hover:bg-[#e8f0ea] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#78c895] dark:border-[#355642] dark:bg-[#1b3427] dark:text-[#a6d7b2] dark:hover:bg-[#243f2f]"
          >
            Ver pedido <ArrowRight size={14} />
          </Link>
        ),
      },
    ],
    [base]
  );

  const table = useReactTable({
    data: filtered,
    columns,
    state: { sorting, pagination: { pageIndex, pageSize: 8 } },
    onSortingChange: (updater) => {
      const next = typeof updater === "function" ? updater(sorting) : updater;
      setSorting(next);
    },
    onPaginationChange: (updater) => {
      const next = typeof updater === "function" ? updater({ pageIndex, pageSize: 8 }) : updater;
      setPageIndex(next.pageIndex);
    },
    getRowId: (row) => row.id,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    manualPagination: false,
  });

  const exportRows = () =>
    downloadExcel("pedidos", ["Pedido", "Cliente", "Fecha", "Total (S/)", "Estado"], filtered.map((o) => [o.number, o.buyerName, o.dateLabel, o.total, ORDER_STATUS_META[o.status].label]));

  return (
    <div className="space-y-4">
      <div className="grid gap-3 rounded-xl bg-white p-4 shadow-[0_1px_8px_rgba(0,0,0,0.08)] dark:bg-card dark:shadow-[0_1px_8px_rgba(0,0,0,0.3)] sm:grid-cols-[1fr_220px_auto]">
        <AdminSearch value={query} onChange={setQuery} placeholder="Buscar por número o cliente..." />
        <span className="relative">
          <select
            value={status}
            onChange={(e) => { setStatus(e.target.value as typeof status); setPageIndex(0); }}
            aria-label="Filtrar por estado"
            className="w-full appearance-none rounded-lg border border-[#e5e8e3] bg-[#fafafa] px-3 py-2.5 pr-9 text-[12.5px] font-semibold focus:border-primary focus:outline-none dark:border-border dark:bg-input dark:text-foreground dark:[color-scheme:dark]"
          >
            <option value="todos">Todos los estados</option>
            {ORDER_STATUSES.map((s) => (
              <option key={s} value={s}>
                {ORDER_STATUS_META[s].label}
              </option>
            ))}
          </select>
          <ChevronDown size={14} className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-[#66736a] dark:text-gray-300" />
        </span>
        <GhostButton className="px-3 py-2 text-[12px]" onClick={exportRows}>
          <Download size={13} /> Excel
        </GhostButton>
      </div>
      {department || province || district ? (
        <div className="flex flex-wrap items-center gap-2 text-[12.5px]">
          <span className="rounded-full bg-[#eef7f0] px-3 py-1 font-semibold text-[#14663c] dark:bg-[#1b3427] dark:text-[#c9e6d4]">
            {[department, province, district].filter(Boolean).join(" · ")}
          </span>
          <button
            type="button"
            onClick={() => {
              void setDepartment("");
              void setProvince("");
              void setDistrict("");
              void setPageIndex(0);
            }}
            className="font-bold text-primary hover:underline dark:text-[#78c895]"
          >
            Quitar filtro de territorio
          </button>
        </div>
      ) : null}

      <AdminCard title={`Pedidos (${filtered.length})`}>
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
        {filtered.length === 0 ? <p className="py-8 text-center text-[13px] text-[#66736a] dark:text-gray-300">Sin resultados.</p> : null}

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-[12.5px] text-[#66736a] dark:text-gray-300">
            Página {table.getState().pagination.pageIndex + 1} de {Math.max(1, table.getPageCount())} · {filtered.length} pedidos
          </p>
          <div className="flex items-center gap-1.5">
            <button type="button" onClick={() => { table.previousPage(); setPageIndex((p) => Math.max(0, p - 1)); }} disabled={!table.getCanPreviousPage()} aria-label="Anterior" className="flex h-8 w-8 items-center justify-center rounded-md border border-[#e5e8e3] dark:border-border disabled:opacity-40">
              <ChevronLeft size={15} />
            </button>
            <button type="button" onClick={() => { table.nextPage(); setPageIndex((p) => p + 1); }} disabled={!table.getCanNextPage()} aria-label="Siguiente" className="flex h-8 w-8 items-center justify-center rounded-md border border-[#e5e8e3] dark:border-border disabled:opacity-40">
              <ChevronRight size={15} />
            </button>
          </div>
        </div>
      </AdminCard>
    </div>
  );
}
