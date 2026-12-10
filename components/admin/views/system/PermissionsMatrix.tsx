"use client";

import { useMemo, useState } from "react";
import { Check, ChevronDown, ChevronsDownUp, ChevronsUpDown, Search, ShieldCheck, X } from "lucide-react";

import { AdminSwitch } from "@/components/admin";
import { ADMIN_PERMISSION_CAPABILITIES, type AdminPermissionKey } from "@/lib/admin-permissions";
import { cn } from "@/lib/utils";
import type { StaffPermissionMap } from "./staffPermissions";

type Props = {
  permissions: StaffPermissionMap;
  disabled: boolean;
  onToggle: (key: AdminPermissionKey) => void;
  onToggleMany: (keys: readonly AdminPermissionKey[], enabled: boolean) => void;
};

type PermissionFilter = "all" | "enabled" | "disabled";

export function PermissionsMatrix({ permissions, disabled, onToggle, onToggleMany }: Props): React.JSX.Element {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<PermissionFilter>("all");
  const groups = Array.from(new Set(ADMIN_PERMISSION_CAPABILITIES.map(({ group }) => group)));
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(() => new Set(groups.slice(0, 1)));
  const normalizedSearch = search.trim().toLocaleLowerCase("es");
  const counts = useMemo(() => ({
    all: ADMIN_PERMISSION_CAPABILITIES.length,
    enabled: ADMIN_PERMISSION_CAPABILITIES.filter(({ key }) => permissions[key]).length,
    disabled: ADMIN_PERMISSION_CAPABILITIES.filter(({ key }) => !permissions[key]).length,
  }), [permissions]);

  const filteredGroups = groups.flatMap((group) => {
    const rows = ADMIN_PERMISSION_CAPABILITIES.filter((item) => {
      if (item.group !== group) return false;
      const matchesSearch = !normalizedSearch || `${item.label} ${item.detail} ${item.key} ${item.group}`.toLocaleLowerCase("es").includes(normalizedSearch);
      const matchesFilter = filter === "all" || (filter === "enabled" ? permissions[item.key] : !permissions[item.key]);
      return matchesSearch && matchesFilter;
    });
    return rows.length ? [{ group, rows }] : [];
  });

  const expandAll = () => setExpandedGroups(new Set(filteredGroups.map(({ group }) => group)));
  const collapseAll = () => setExpandedGroups(new Set());
  const toggleGroup = (group: string) => setExpandedGroups((current) => {
    const next = new Set(current);
    if (next.has(group)) next.delete(group);
    else next.add(group);
    return next;
  });

  const filterOptions: { id: PermissionFilter; label: string }[] = [
    { id: "all", label: "Todos" },
    { id: "enabled", label: "Habilitados" },
    { id: "disabled", label: "Deshabilitados" },
  ];

  return <div className="space-y-3">
    <div className="flex flex-col gap-3 rounded-xl border border-[#e5e8e3] bg-[#f8faf7] p-3 dark:border-border dark:bg-[#131d17] sm:p-4">
      <div className="flex flex-col gap-3 xl:flex-row xl:items-center">
        <label className="relative min-w-0 flex-1">
          <span className="sr-only">Buscar entre los permisos</span>
          <Search size={16} aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[#7b877f]" />
          <input
            type="search"
            value={search}
            onChange={(event) => {
              const value = event.target.value;
              setSearch(value);
              if (value.trim()) setExpandedGroups(new Set(groups));
            }}
            placeholder="Buscar permiso, acción o área…"
            className="min-h-11 w-full rounded-lg border border-[#dce3dc] bg-white pr-10 pl-9 text-sm text-[#17251c] outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/15 dark:border-[#34463a] dark:bg-[#101813] dark:text-foreground"
          />
          {search ? <button type="button" onClick={() => setSearch("")} aria-label="Limpiar búsqueda" className="absolute top-1/2 right-2 flex size-8 -translate-y-1/2 items-center justify-center rounded-md text-[#66736a] hover:bg-[#edf1ed] focus-visible:outline-2 focus-visible:outline-primary dark:hover:bg-muted"><X size={15} /></button> : null}
        </label>
        <div className="flex min-h-11 flex-wrap items-center gap-1 rounded-lg border border-[#e5e8e3] bg-white p-1 dark:border-border dark:bg-card" role="group" aria-label="Filtrar permisos">
          {filterOptions.map(({ id, label }) => <button
            key={id}
            type="button"
            aria-pressed={filter === id}
            onClick={() => { setFilter(id); setExpandedGroups(new Set(groups)); }}
            className={cn("inline-flex min-h-9 items-center gap-1.5 rounded-md px-2.5 text-[11.5px] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-primary sm:px-3", filter === id ? "bg-[#e9f3ec] text-[#176b3b] dark:bg-[#1e3a29] dark:text-[#a6d7b2]" : "text-[#66736a] hover:bg-[#f3f5f2] dark:text-muted-foreground dark:hover:bg-muted")}
          >
            {filter === id ? <Check size={13} aria-hidden="true" /> : null}
            {label}<span className="tabular-nums opacity-70">{counts[id]}</span>
          </button>)}
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#e5e8e3] pt-2.5 dark:border-border">
        <p className="text-[11.5px] text-[#66736a] dark:text-muted-foreground" aria-live="polite">
          {filteredGroups.reduce((sum, item) => sum + item.rows.length, 0)} permisos en {filteredGroups.length} áreas
        </p>
        <div className="flex items-center gap-1">
          <button type="button" onClick={expandAll} className="inline-flex min-h-9 items-center gap-1.5 rounded-lg px-2.5 text-[11.5px] font-semibold text-primary transition-colors hover:bg-[#e9f3ec] focus-visible:outline-2 focus-visible:outline-primary dark:hover:bg-[#1e3a29]"><ChevronsDownUp size={14} aria-hidden="true" />Abrir todas</button>
          <button type="button" onClick={collapseAll} className="inline-flex min-h-9 items-center gap-1.5 rounded-lg px-2.5 text-[11.5px] font-semibold text-[#66736a] transition-colors hover:bg-[#edf1ed] focus-visible:outline-2 focus-visible:outline-primary dark:text-muted-foreground dark:hover:bg-muted"><ChevronsUpDown size={14} aria-hidden="true" />Cerrar todas</button>
        </div>
      </div>
    </div>

    <div className="hidden grid-cols-[minmax(0,1fr)_84px_84px] items-center border-b border-[#e5e8e3] px-4 pb-2 text-[10px] font-bold text-[#66736a] sm:grid sm:grid-cols-[minmax(0,1fr)_112px_112px] dark:border-border dark:text-muted-foreground">
      <span>Permiso</span><span className="text-center">SUPERADMIN</span><span className="text-center">ADMIN</span>
    </div>
    {filteredGroups.map(({ group, rows }) => {
      const enabled = rows.filter(({ key }) => permissions[key]).length;
      const groupKeys = rows.map(({ key }) => key);
      const isOpen = expandedGroups.has(group);
      return <details key={group} open={isOpen} className="group/permission overflow-hidden rounded-xl border border-[#e5e8e3] bg-white dark:border-border dark:bg-card">
        <summary onClick={(event) => { event.preventDefault(); toggleGroup(group); }} className="flex min-h-12 cursor-pointer list-none items-center gap-3 px-4 py-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary [&::-webkit-details-marker]:hidden">
          <ChevronDown size={16} className={cn("shrink-0 text-[#66736a] transition-transform duration-200", isOpen && "rotate-180")} aria-hidden="true" />
          <span className="min-w-0 flex-1 text-[13px] font-bold">{group}</span>
          <span className={cn("rounded-full px-2.5 py-1 text-[10.5px] font-bold", enabled === rows.length ? "bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-200" : enabled === 0 ? "bg-[#f1f3f0] text-[#66736a] dark:bg-muted dark:text-muted-foreground" : "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-200")}>
            {enabled}/{rows.length} habilitados{normalizedSearch || filter !== "all" ? " en lista" : ""}
          </span>
        </summary>
        <div className="border-t border-[#eef0ec] dark:border-border">
          <div className="flex flex-wrap items-center justify-between gap-2 bg-[#f8faf7] px-4 py-2 dark:bg-[#131d17]">
            <span className="text-[10.5px] font-semibold text-[#66736a] dark:text-muted-foreground">{normalizedSearch || filter !== "all" ? "Acciones sobre los resultados de esta área" : "Acciones de esta área"}</span>
            <div className="flex gap-1.5">
              <button type="button" disabled={disabled || enabled === rows.length} onClick={() => onToggleMany(groupKeys, true)} className="inline-flex min-h-9 items-center rounded-md px-2.5 text-[11px] font-bold text-primary transition-colors hover:bg-[#e9f3ec] focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-45 dark:hover:bg-[#1e3a29]">Habilitar {normalizedSearch || filter !== "all" ? "resultados" : "todas"}</button>
              <button type="button" disabled={disabled || enabled === 0} onClick={() => onToggleMany(groupKeys, false)} className="inline-flex min-h-9 items-center rounded-md px-2.5 text-[11px] font-semibold text-[#66736a] transition-colors hover:bg-[#edf1ed] focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-45 dark:text-muted-foreground dark:hover:bg-muted">Quitar {normalizedSearch || filter !== "all" ? "resultados" : "todas"}</button>
            </div>
          </div>
          <table className="w-full table-fixed text-left">
            <colgroup><col /><col className="w-[84px] sm:w-28" /><col className="w-[84px] sm:w-28" /></colgroup>
            <thead className="sm:hidden"><tr className="text-[9px] font-bold text-[#66736a] dark:text-muted-foreground"><th className="px-3 py-2">Permiso</th><th className="px-1 py-2 text-center">SUPERADMIN</th><th className="px-1 py-2 text-center">ADMIN</th></tr></thead>
            <tbody className="divide-y divide-[#f0f2ef] dark:divide-border">
              {rows.map(({ key, label, detail }) => <tr key={key}>
                <th scope="row" className="px-3 py-3 font-normal sm:px-4">
                  <span className="block text-[11.5px] font-semibold text-[#17251c] dark:text-foreground sm:text-[12px]">{label}</span>
                  <span className="mt-0.5 block max-w-2xl text-[10.5px] leading-relaxed text-[#66736a] dark:text-muted-foreground sm:text-[11px]">{detail}</span>
                </th>
                <td className="px-1 py-2 text-center sm:px-3"><span className="inline-flex justify-center" title="Acceso completo, siempre activo"><AdminSwitch checked onChange={() => {}} disabled label={`SUPERADMIN: ${label}`} /></span><span className="sr-only">Acceso completo</span></td>
                <td className="px-1 py-2 text-center sm:px-3"><span className="inline-flex justify-center" title={permissions[key] ? "Habilitado" : "Deshabilitado"}><AdminSwitch checked={permissions[key]} onChange={() => onToggle(key)} disabled={disabled} label={`${permissions[key] ? "Deshabilitar" : "Habilitar"} para ADMIN: ${label}`} /></span></td>
              </tr>)}
            </tbody>
          </table>
          <p className="flex items-center gap-1.5 border-t border-[#eef0ec] px-4 py-2 text-[10.5px] text-[#66736a] dark:border-border dark:text-muted-foreground"><ShieldCheck size={12} aria-hidden="true" />CUSTOMER no tiene acceso al panel</p>
        </div>
      </details>;
    })}
    {filteredGroups.length === 0 ? <div className="rounded-xl border border-dashed border-[#ccd6ce] px-4 py-10 text-center dark:border-border"><Search size={18} aria-hidden="true" className="mx-auto text-[#7b877f]" /><p className="mt-2 text-sm font-semibold">No encontramos permisos</p><p className="mt-1 text-xs text-[#66736a] dark:text-muted-foreground">Prueba con otra búsqueda o cambia el filtro.</p></div> : null}
  </div>;
}
