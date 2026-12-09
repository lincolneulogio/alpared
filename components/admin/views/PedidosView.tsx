"use client";

import { useMemo } from "react";
import { Download } from "lucide-react";
import {
  getCoreRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
} from "@tanstack/react-table";
import { useQueryState, parseAsString, parseAsStringEnum, parseAsInteger } from "nuqs";
import { AdminSearch, GhostButton } from "@/components/admin";
import { useAccount } from "@/components/cuenta";
import { ORDER_STATUS_META } from "@/components/cuenta/data";
import { downloadExcel } from "@/components/admin/excel";
import { FilterSelect } from "./orders/FilterSelect";
import { ORDER_STATUSES, type OrderStatusValue } from "./orders/orderStatuses";
import { ORDER_COLUMNS } from "./orders/pedidos/orderColumns";
import { OrdersTable } from "./orders/pedidos/OrdersTable";
import { SORTING_PARSER } from "./orders/pedidos/sortingParser";
import { PIPELINE_STAGES, pipelineStage, type PipelineStage } from "@/lib/orders/pipeline";

const PAGE_SIZE = 8;

type StatusFilter = "todos" | OrderStatusValue;

const STATUS_OPTIONS: Record<StatusFilter, string> = {
  todos: "Todos los estados",
  ...Object.fromEntries(ORDER_STATUSES.map((s) => [s, ORDER_STATUS_META[s].label])),
} as Record<StatusFilter, string>;

type StageFilter = "todas" | PipelineStage;

const STAGE_OPTIONS = {
  todas: "Todas las etapas",
  ...Object.fromEntries(PIPELINE_STAGES.map((stage) => [stage.id, stage.label])),
} as Record<StageFilter, string>;

export function PedidosView() {
  const { orders } = useAccount();

  /* ─── nuqs: filtros en URL (?q=&estado=&page=) ───────────── */
  const [query, setQuery] = useQueryState("q", parseAsString.withDefault(""));
  const [department, setDepartment] = useQueryState("departamento", parseAsString.withDefault(""));
  const [province, setProvince] = useQueryState("provincia", parseAsString.withDefault(""));
  const [district, setDistrict] = useQueryState("distrito", parseAsString.withDefault(""));
  const [status, setStatus] = useQueryState(
    "estado",
    parseAsStringEnum<StatusFilter>(["todos", ...ORDER_STATUSES]).withDefault("todos")
  );
  const [stage, setStage] = useQueryState(
    "etapa",
    parseAsStringEnum<StageFilter>(["todas", ...PIPELINE_STAGES.map(({ id }) => id)]).withDefault("todas")
  );
  const [pageIndex, setPageIndex] = useQueryState("page", parseAsInteger.withDefault(0));
  const [sorting, setSorting] = useQueryState("sort", SORTING_PARSER);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return orders.filter((o) => {
      if (status !== "todos" && o.status !== status) return false;
      if (stage !== "todas" && pipelineStage(o) !== stage) return false;
      if (department && (o.shippingDepartment ?? "") !== department) return false;
      if (province && (o.shippingProvince ?? "") !== province) return false;
      if (district && (o.shippingDistrict ?? "") !== district) return false;
      if (q && !`${o.id} ${o.number} ${o.buyerName} ${o.shippingDepartment ?? ""} ${o.shippingProvince ?? ""} ${o.shippingDistrict ?? ""}`.toLowerCase().includes(q.replace("#", ""))) return false;
      return true;
    });
  }, [orders, query, status, stage, department, province, district]);

  const table = useReactTable({
    data: filtered,
    columns: ORDER_COLUMNS,
    state: { sorting, pagination: { pageIndex, pageSize: PAGE_SIZE } },
    onSortingChange: (updater) => {
      const next = typeof updater === "function" ? updater(sorting) : updater;
      setSorting(next);
    },
    onPaginationChange: (updater) => {
      const next = typeof updater === "function" ? updater({ pageIndex, pageSize: PAGE_SIZE }) : updater;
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
      <div className="grid gap-3 rounded-xl bg-white p-4 shadow-[0_1px_8px_rgba(0,0,0,0.08)] dark:bg-card dark:shadow-[0_1px_8px_rgba(0,0,0,0.3)] sm:grid-cols-[1fr_200px_220px_auto]">
        <AdminSearch value={query} onChange={setQuery} placeholder="Buscar por número o cliente..." />
        <FilterSelect
          label="Filtrar por estado"
          value={status}
          onChange={(value) => { setStatus(value); setPageIndex(0); }}
          options={STATUS_OPTIONS}
        />
        <FilterSelect
          label="Filtrar por etapa de la operación"
          value={stage}
          onChange={(value) => { setStage(value); setPageIndex(0); }}
          options={STAGE_OPTIONS}
        />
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

      <OrdersTable
        table={table}
        total={filtered.length}
        onPrevious={() => { table.previousPage(); setPageIndex((p) => Math.max(0, p - 1)); }}
        onNext={() => { table.nextPage(); setPageIndex((p) => p + 1); }}
      />
    </div>
  );
}
