"use client";

import { useMemo } from "react";
import { ChevronDown, Download, History } from "lucide-react";
import { useQueryState, parseAsString } from "nuqs";
import { groupBy } from "es-toolkit";
import { AdminCard, AdminSearch, GhostButton, type AdminBase } from "@/components/admin";
import { downloadExcel } from "@/components/admin/excel";
import { useAdminAudit } from "@/components/admin/useAdminAudit";

export function AuditoriaView({ base }: { base: AdminBase }) {
  void base;
  const { audit, loading, error, refresh } = useAdminAudit();

  /* ─── nuqs: filtros en URL (?q=&mod=) ───────────────────── */
  const [query, setQuery] = useQueryState("q", parseAsString.withDefault(""));
  const allModules = useMemo(
    () => ["todos", ...Array.from(new Set(audit.map((a) => a.module)))] as const,
    [audit]
  );
  const [module, setModule] = useQueryState(
    "mod",
    parseAsString.withDefault("todos")
  );

  /* ─── Filtrado ───────────────────────────────────────────── */
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return audit.filter((a) => {
      if (module !== "todos" && a.module !== module) return false;
      if (q && !`${a.user} ${a.action} ${a.module}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [audit, query, module]);

  /* ─── Agrupación por módulo (es-toolkit) cuando mostramos todos ── */
  const grouped = useMemo(
    () => (module === "todos" && !query.trim() ? groupBy(filtered, (a) => a.module) : null),
    [filtered, module, query]
  );

  return (
    <div className="space-y-4">
      <div className="grid gap-3 rounded-xl bg-white p-4 shadow-[0_1px_8px_rgba(0,0,0,0.08)] dark:bg-card dark:shadow-[0_1px_8px_rgba(0,0,0,0.3)] sm:grid-cols-[1fr_220px_auto]">
        <AdminSearch value={query} onChange={setQuery} placeholder="Buscar por usuario o acción..." />
        <span className="relative">
          <select
            value={module}
            onChange={(e) => setModule(e.target.value || null)}
            aria-label="Filtrar por módulo"
            className="w-full appearance-none rounded-lg border border-[#e5e8e3] bg-[#fafafa] px-3 py-2.5 pr-9 text-[12.5px] font-semibold focus:border-primary focus:outline-none dark:border-border dark:bg-input dark:text-foreground dark:[color-scheme:dark]"
          >
            {allModules.map((m) => (
              <option key={m} value={m}>{m === "todos" ? "Todos los módulos" : m}</option>
            ))}
          </select>
          <ChevronDown size={14} className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-[#66736a] dark:text-gray-300" />
        </span>
        <GhostButton
          className="px-3 py-2 text-[12px]"
          onClick={() => downloadExcel("auditoria", ["Usuario", "Acción", "Módulo", "Fecha"], filtered.map((a) => [a.user, a.action, a.module, a.date]))}
        >
          <Download size={13} /> Exportar
        </GhostButton>
      </div>

      {loading ? (
        <AdminCard title="Auditoría"><p className="py-6 text-center text-[13px] text-[#66736a]">Cargando historial…</p></AdminCard>
      ) : error ? (
        <AdminCard title="Auditoría">
          <p role="alert" className="text-[13px] text-red-700">{error}</p>
          <GhostButton className="mt-3" onClick={() => void refresh()}>Reintentar</GhostButton>
        </AdminCard>
      ) : filtered.length === 0 ? (
        <AdminCard title="Registros de auditoría (0)"><p className="py-6 text-center text-[13px] text-[#66736a]">Sin registros para mostrar.</p></AdminCard>
      ) : grouped ? (
        /* Vista agrupada por módulo cuando no hay filtros activos */
        <div className="space-y-4">
          {Object.entries(grouped).map(([mod, entries]) => (
            <AdminCard key={mod} title={`${mod} (${entries.length})`}>
              <ul className="space-y-3">
                {entries.map((a) => (
                  <li key={a.id} className="flex items-start gap-3 rounded-lg bg-[#faf8f1] p-3.5 dark:bg-muted">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white dark:bg-card">
                      <History size={16} className="text-primary" />
                    </span>
                    <div className="min-w-0 flex-1 text-[12.5px]">
                      <p><strong>{a.user}</strong></p>
                      <p className="mt-0.5 text-[#475467] dark:text-gray-300">{a.action}</p>
                      <p className="mt-0.5 text-[11.5px] text-[#929b94] dark:text-gray-300">{a.date}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </AdminCard>
          ))}
        </div>
      ) : (
        /* Vista plana cuando hay búsqueda o filtro de módulo activo */
        <AdminCard title={`Registros de auditoría (${filtered.length})`}>
          <ul className="space-y-3">
            {filtered.map((a) => (
              <li key={a.id} className="flex items-start gap-3 rounded-lg bg-[#faf8f1] p-3.5 dark:bg-muted">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white dark:bg-card">
                  <History size={16} className="text-primary" />
                </span>
                <div className="min-w-0 flex-1 text-[12.5px]">
                  <p><strong>{a.user}</strong> · <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-bold text-primary dark:text-[#a6d7b2]">{a.module}</span></p>
                  <p className="mt-0.5 text-[#475467] dark:text-gray-300">{a.action}</p>
                  <p className="mt-0.5 text-[11.5px] text-[#929b94] dark:text-gray-300">{a.date}</p>
                </div>
              </li>
            ))}
          </ul>
          {filtered.length === 0 ? <p className="py-6 text-center text-[13px] text-[#66736a] dark:text-gray-300">Sin resultados.</p> : null}
        </AdminCard>
      )}
    </div>
  );
}
