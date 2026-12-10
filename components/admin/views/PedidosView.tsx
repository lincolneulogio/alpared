"use client";

import { Download } from "lucide-react";
import { toast } from "sonner";
import { getCoreRowModel, useReactTable } from "@tanstack/react-table";
import { useQueryState, parseAsString, parseAsStringEnum, parseAsInteger } from "nuqs";
import { AdminSearch, GhostButton } from "@/components/admin";
import { ORDER_STATUS_META } from "@/components/cuenta/data";
import { downloadExcel } from "@/components/admin/excel";
import { FilterSelect } from "./orders/FilterSelect";
import { ORDER_STATUSES, type OrderStatusValue } from "./orders/orderStatuses";
import { ORDER_COLUMNS } from "./orders/pedidos/orderColumns";
import { OrdersTable } from "./orders/pedidos/OrdersTable";
import { SORTING_PARSER } from "./orders/pedidos/sortingParser";
import { fetchAllAdminOrders, useAdminOrderPage } from "./orders/useAdminOrders";
import { useDebouncedValue } from "./orders/useDebouncedValue";
import { PIPELINE_STAGES, type PipelineStage } from "@/lib/orders/pipeline";
import type { AdminOrderListParams } from "@/lib/admin/orders/list-query";

const PAGE_SIZE = 20;

/** Columna de la tabla → campo de orden del servidor. */
const SORT_FIELD: Record<string, NonNullable<AdminOrderListParams["sort"]>> = {
  id: "createdAt",
  buyerName: "buyerName",
  total: "total",
  status: "status",
};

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

  const search = useDebouncedValue(query);
  const [sort] = sorting;
  const filters: AdminOrderListParams = {
    q: search.trim() || undefined,
    status: status === "todos" ? undefined : status,
    stages: stage === "todas" ? undefined : [stage],
    department: department || undefined,
    province: province || undefined,
    district: district || undefined,
    sort: sort ? SORT_FIELD[sort.id] : undefined,
    dir: sort ? (sort.desc ? "desc" : "asc") : undefined,
  };
  const { orders, total } = useAdminOrderPage({ ...filters, scope: "orders", page: pageIndex + 1, pageSize: PAGE_SIZE });

  const table = useReactTable({
    data: orders,
    columns: ORDER_COLUMNS,
    state: { sorting, pagination: { pageIndex, pageSize: PAGE_SIZE } },
    onSortingChange: (updater) => {
      const next = typeof updater === "function" ? updater(sorting) : updater;
      void setSorting(next);
      void setPageIndex(0);
    },
    onPaginationChange: (updater) => {
      const next = typeof updater === "function" ? updater({ pageIndex, pageSize: PAGE_SIZE }) : updater;
      void setPageIndex(next.pageIndex);
    },
    getRowId: (row) => row.id,
    getCoreRowModel: getCoreRowModel(),
    manualSorting: true,
    manualPagination: true,
    rowCount: total,
  });

  const exportRows = async () => {
    try {
      const rows = await fetchAllAdminOrders(filters);
      downloadExcel("pedidos", ["Pedido", "Cliente", "Fecha", "Total (S/)", "Estado"], rows.map((o) => [o.number, o.buyerName, o.dateLabel, o.total, ORDER_STATUS_META[o.status].label]));
    } catch {
      toast.error("No se pudo exportar los pedidos");
    }
  };

  return (
    <div className="space-y-4">
      <div className="grid gap-3 rounded-xl bg-white p-4 shadow-[0_1px_8px_rgba(0,0,0,0.08)] dark:bg-card dark:shadow-[0_1px_8px_rgba(0,0,0,0.3)] sm:grid-cols-[1fr_200px_220px_auto]">
        <AdminSearch value={query} onChange={(value) => { void setQuery(value); void setPageIndex(0); }} placeholder="Buscar por número o cliente..." />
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
        <GhostButton className="px-3 py-2 text-[12px]" onClick={() => void exportRows()}>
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
        total={total}
      />
    </div>
  );
}
