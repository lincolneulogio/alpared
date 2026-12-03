"use client";

import { useMemo, useState } from "react";
import { CalendarDays, ChevronDown, ChevronLeft, ChevronRight, Package, Search } from "lucide-react";
import { AccountBanner, AccountShell, OrdersTable, useAccount, type OrderStatus } from "@/components/cuenta";
import { ORDER_STATUS_META } from "@/components/cuenta/data";
import { cn } from "@/lib/utils";

const PAGE_SIZE = 5;

export default function MisPedidosPage() {
  const { orders } = useAccount();
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<"todos" | OrderStatus>("todos");
  const [fromDate, setFromDate] = useState("");
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return orders.filter((o) => {
      if (status !== "todos" && o.status !== status) return false;
      if (fromDate && o.dateISO < fromDate) return false;
      if (q && !`${o.id} ${o.number}`.toLowerCase().includes(q.replace("#", ""))) return false;
      return true;
    });
  }, [orders, query, status, fromDate]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const visible = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const reset = () => setPage(1);
  const hasFilters = query !== "" || status !== "todos" || fromDate !== "";
  const clearFilters = () => {
    setQuery("");
    setStatus("todos");
    setFromDate("");
    setPage(1);
  };

  return (
    <AccountShell
      crumbs={[{ label: "Inicio", href: "/" }, { label: "Mi cuenta", href: "/mi-cuenta" }, { label: "Mis pedidos" }]}
      title="Mis pedidos"
      subtitle="Consulta el historial de tus compras y revisa el estado de cada pedido."
    >
      <div className="space-y-5">
        <AccountBanner
          icon={<Package size={22} />}
          title="Aquí encontrarás todos tus pedidos"
          text="Revisa el estado de tus compras, consulta los detalles y realiza un seguimiento de tus envíos."
          quote="Te avisamos en cada paso: confirmación, pago y envío."
        />

        {/* Filtros */}
        <div className="grid gap-3 rounded-xl bg-white p-4 shadow-[0_1px_8px_rgba(0,0,0,0.08)] sm:grid-cols-[1fr_220px_220px_auto] dark:bg-card dark:shadow-[0_1px_8px_rgba(0,0,0,0.3)]">
          <label className="relative block">
            <span className="sr-only">Buscar por código de pedido</span>
            <Search size={15} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[#929b94] dark:text-[#a4b0a7]" />
            <input
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                reset();
              }}
              placeholder="Buscar por código de pedido..."
              className="w-full rounded-lg border border-[#e5e8e3] bg-[#fafafa] py-2.5 pr-3 pl-9 text-[13px] focus:border-primary focus:outline-none dark:bg-input dark:border-[#304036]"
            />
          </label>
          <label className="block text-[12px] font-bold">
            Estado
            <span className="relative mt-1 block font-normal">
              <select
                value={status}
                onChange={(e) => {
                  setStatus(e.target.value as typeof status);
                  reset();
                }}
                className="w-full appearance-none rounded-lg border border-[#e5e8e3] bg-[#fafafa] px-3 py-2.5 text-[13px] focus:border-primary focus:outline-none dark:bg-input dark:border-[#304036]"
              >
                <option value="todos">Todos</option>
                {(Object.keys(ORDER_STATUS_META) as OrderStatus[]).map((s) => (
                  <option key={s} value={s}>
                    {ORDER_STATUS_META[s].label}
                  </option>
                ))}
              </select>
              <ChevronDown size={14} className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-[#66736a] dark:text-[#a4b0a7]" />
            </span>
          </label>
          <label className="block text-[12px] font-bold">
            Desde
            <span className="relative mt-1 block font-normal">
              <CalendarDays size={14} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[#66736a] dark:text-[#a4b0a7]" />
              <input
                type="date"
                value={fromDate}
                onChange={(e) => {
                  setFromDate(e.target.value);
                  reset();
                }}
                aria-label="Filtrar desde fecha"
                className="w-full rounded-lg border border-[#e5e8e3] bg-[#fafafa] py-2.5 pr-3 pl-9 text-[13px] focus:border-primary focus:outline-none dark:bg-input dark:border-[#304036]"
              />
            </span>
          </label>
          {hasFilters ? (
            <button
              type="button"
              onClick={clearFilters}
              className="self-end rounded-lg border border-[#e5e8e3] px-4 py-2.5 text-[12.5px] font-bold text-[#475467] transition-colors hover:border-primary hover:text-primary dark:text-[#a4b0a7] dark:border-[#304036] dark:hover:text-[#78c895]"
            >
              Limpiar
            </button>
          ) : null}
        </div>

        {/* Tabla */}
        <section className="rounded-xl bg-white p-5 shadow-[0_1px_8px_rgba(0,0,0,0.08)] dark:bg-card dark:shadow-[0_1px_8px_rgba(0,0,0,0.3)]" aria-label="Historial de pedidos">
          {visible.length === 0 ? (
            <p className="py-10 text-center text-[13px] text-[#66736a] dark:text-[#a4b0a7]">
              No encontramos pedidos con esos filtros.
            </p>
          ) : (
            <OrdersTable orders={visible} />
          )}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-[12.5px] text-[#66736a] dark:text-[#a4b0a7]">
              Mostrando {(safePage - 1) * PAGE_SIZE + 1} a {Math.min(safePage * PAGE_SIZE, filtered.length)} de {filtered.length} pedidos
            </p>
            {totalPages > 1 ? (
              <nav className="flex items-center gap-1.5" aria-label="Paginación">
                <button
                  type="button"
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={safePage === 1}
                  aria-label="Anterior"
                  className="flex h-8 w-8 items-center justify-center rounded-md border border-[#e5e8e3] disabled:opacity-40 dark:border-[#304036]"
                >
                  <ChevronLeft size={15} />
                </button>
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPage(p)}
                    aria-current={p === safePage ? "page" : undefined}
                    className={cn(
                      "h-8 w-8 rounded-md text-[13px] font-bold",
                      p === safePage ? "bg-primary text-white" : "border border-[#e5e8e3] dark:border-[#304036]"
                    )}
                  >
                    {p}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={safePage === totalPages}
                  aria-label="Siguiente"
                  className="flex h-8 w-8 items-center justify-center rounded-md border border-[#e5e8e3] disabled:opacity-40 dark:border-[#304036]"
                >
                  <ChevronRight size={15} />
                </button>
              </nav>
            ) : null}
          </div>
        </section>
      </div>
    </AccountShell>
  );
}
