"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import { AlertTriangle, ChevronDown, Clock, MapPin, Package, Pencil, Store, Truck } from "lucide-react";
import { useQueryState, parseAsString, parseAsStringEnum } from "nuqs";
import { toast } from "sonner";
import { formatPEN } from "@/components/cart/CartContext";
import {
  AdminCard,
  AdminModal,
  AdminSearch,
  AdminStat,
  GhostButton,
  PrimaryButton,
  adminInput,
  useAdmin,
  type AdminBase,
} from "@/components/admin";
import { useAccount } from "@/components/cuenta";
import { DEFAULT_SHIPPING_ZONES, PERU_DEPARTMENTS, type ShippingZone, type ShippingZoneId } from "@/lib/site/types";
import { useAdminSite } from "@/lib/site/use-site";
import type { AccountOrder, ShipmentStatus } from "@/lib/store/account-store";
import { MapaZonas } from "@/components/mapa/MapaZonas";
import { cn } from "@/lib/utils";

interface ShipmentDraft {
  carrier: string;
  tracking: string;
  state: ShipmentStatus;
}

type StatusFilter = "todos" | ShipmentStatus;
type MethodFilter = "todos" | "nacional" | "recojo";

const SHIPMENT_STATUSES: ShipmentStatus[] = ["pendiente", "preparando", "en-ruta", "entregado", "incidencia"];

const STATUS_META: Record<ShipmentStatus, { label: string; pill: string }> = {
  pendiente: { label: "Pendiente", pill: "bg-amber-500/10 text-amber-700 dark:bg-amber-400/10 dark:text-amber-300" },
  preparando: { label: "Preparando", pill: "bg-sky-500/10 text-sky-700 dark:bg-sky-400/10 dark:text-sky-300" },
  "en-ruta": { label: "En ruta", pill: "bg-[#1a7f4b]/10 text-[#14663c] dark:bg-green-400/10 dark:text-green-300" },
  entregado: { label: "Entregado", pill: "bg-emerald-500/10 text-emerald-800 dark:bg-emerald-400/10 dark:text-emerald-200" },
  incidencia: { label: "Incidencia", pill: "bg-red-50 text-red-600 dark:bg-red-400/10 dark:text-red-300" },
};

const STATUS_FILTER_LABEL: Record<StatusFilter, string> = {
  todos: "Todos los estados",
  ...Object.fromEntries(SHIPMENT_STATUSES.map((status) => [status, STATUS_META[status].label])),
} as Record<StatusFilter, string>;

const METHOD_FILTER_LABEL: Record<MethodFilter, string> = {
  todos: "Todos los métodos",
  nacional: "Envío nacional",
  recojo: "Recojo coordinado",
};

const ZONE_TONE: Record<ShippingZoneId, { bar: string; icon: string; Icon: typeof Truck }> = {
  "lima-callao": {
    bar: "bg-primary",
    icon: "bg-[#eef3ec] text-primary dark:bg-[#267747]/20 dark:text-[#83c999]",
    Icon: Truck,
  },
  centro: {
    bar: "bg-amber-500",
    icon: "bg-amber-50 text-amber-700 dark:bg-amber-400/10 dark:text-amber-300",
    Icon: MapPin,
  },
  resto: {
    bar: "bg-sky-600",
    icon: "bg-sky-50 text-sky-700 dark:bg-sky-400/10 dark:text-sky-300",
    Icon: Package,
  },
  recojo: {
    bar: "bg-[#8a6a2f]",
    icon: "bg-[#f4f1e4] text-[#6b5018] dark:bg-amber-400/10 dark:text-amber-200",
    Icon: Store,
  },
};

function draftFor(order: AccountOrder, form: Record<string, ShipmentDraft>): ShipmentDraft {
  return form[order.id] ?? {
    carrier: order.shipmentCarrier ?? "",
    tracking: order.shipmentTracking ?? "",
    state: order.shipmentStatus,
  };
}

function isDirty(order: AccountOrder, draft: ShipmentDraft): boolean {
  return draft.carrier !== (order.shipmentCarrier ?? "")
    || draft.tracking !== (order.shipmentTracking ?? "")
    || draft.state !== order.shipmentStatus;
}

function destinationOf(order: AccountOrder): string {
  return [order.shippingDistrict, order.shippingProvince, order.shippingDepartment].filter(Boolean).join(", ");
}

function fold(value: string): string {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

export function EnviosView({ base }: { base: AdminBase }) {
  const { orders, updateOrderShipment } = useAccount();
  const { log } = useAdmin();
  const { settings, saveShippingZones } = useAdminSite();

  const [query, setQuery] = useQueryState("q", parseAsString.withDefault(""));
  const [status, setStatus] = useQueryState(
    "estado",
    parseAsStringEnum<StatusFilter>(["todos", ...SHIPMENT_STATUSES]).withDefault("todos"),
  );
  const [method, setMethod] = useQueryState(
    "metodo",
    parseAsStringEnum<MethodFilter>(["todos", "nacional", "recojo"]).withDefault("todos"),
  );

  const [form, setForm] = useState<Record<string, ShipmentDraft>>({});
  const [zones, setZones] = useState<ShippingZone[]>(DEFAULT_SHIPPING_ZONES);
  const [editingZone, setEditingZone] = useState<number | null>(null);
  const [zonePreview, setZonePreview] = useState<{ id: ShippingZoneId; departments: string[] } | null>(null);
  const [savingZone, setSavingZone] = useState(false);
  const [savingOrderId, setSavingOrderId] = useState<string | null>(null);

  useEffect(() => {
    if (settings?.shippingZones) setZones(settings.shippingZones);
  }, [settings?.shippingZones]);

  const displayZones = useMemo(() => {
    if (!zonePreview) return zones;
    const claimed = new Set(zonePreview.departments);
    return zones.map((zone) => {
      if (zone.id === zonePreview.id) return { ...zone, departments: zonePreview.departments };
      if (zonePreview.id === "recojo" || zone.id === "recojo") return zone;
      return { ...zone, departments: zone.departments.filter((department) => !claimed.has(department)) };
    });
  }, [zonePreview, zones]);

  const counts = useMemo(() => {
    const tally = { pendiente: 0, preparando: 0, "en-ruta": 0, entregado: 0, incidencia: 0 } satisfies Record<ShipmentStatus, number>;
    for (const order of orders) tally[order.shipmentStatus] += 1;
    return tally;
  }, [orders]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase().replace("#", "");
    return orders.filter((order) => {
      if (status !== "todos" && order.shipmentStatus !== status) return false;
      if (method !== "todos" && order.shippingMethod !== method) return false;
      if (!q) return true;
      const haystack = `${order.number} ${order.id} ${order.buyerName} ${order.shippingDistrict} ${order.shippingDepartment} ${order.shipmentCarrier ?? ""} ${order.shipmentTracking ?? ""}`.toLowerCase();
      return haystack.includes(q);
    });
  }, [orders, query, status, method]);

  const persistZone = async (updatedZone: ShippingZone) => {
    const claimed = new Set(updatedZone.departments);
    const next = zones.map((zone) => {
      if (zone.id === updatedZone.id) return updatedZone;
      if (updatedZone.id === "recojo" || zone.id === "recojo") return zone;
      return { ...zone, departments: zone.departments.filter((department) => !claimed.has(department)) };
    });
    setSavingZone(true);
    try {
      const snapshot = await saveShippingZones(next);
      setZones(snapshot.settings.shippingZones);
      toast.success(`Zona "${updatedZone.name}" actualizada`);
      log(`Actualizó la zona de envío ${updatedZone.name}`, "Envíos");
      setEditingZone(null);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "No se pudieron guardar las tarifas de envío");
    } finally {
      setSavingZone(false);
    }
  };

  const patchDraft = (order: AccountOrder, patch: Partial<ShipmentDraft>) => {
    setForm((current) => ({ ...current, [order.id]: { ...draftFor(order, current), ...patch } }));
  };

  const save = async (orderId: string, notify = false) => {
    const order = orders.find((item) => item.id === orderId);
    if (!order) return;
    const draft = draftFor(order, form);
    setSavingOrderId(orderId);
    try {
      await updateOrderShipment(orderId, {
        carrier: draft.carrier,
        tracking: draft.tracking,
        status: draft.state,
      }, notify);
      log(`Actualizó el envío del pedido ${order.number} (${STATUS_META[draft.state].label})`, "Envíos");
      toast.success(notify
        ? "Envío guardado y notificación registrada"
        : `Envío del pedido ${order.number} guardado`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "No se pudo actualizar el envío");
    } finally {
      setSavingOrderId(null);
    }
  };

  const toggleStatus = (next: ShipmentStatus) => {
    void setStatus(status === next ? "todos" : next);
  };

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatFilter active={status === "pendiente"} onClick={() => toggleStatus("pendiente")} icon={<Clock size={18} />} label="Pendientes de despacho" value={String(counts.pendiente)} />
        <StatFilter active={status === "en-ruta"} onClick={() => toggleStatus("en-ruta")} icon={<Truck size={18} />} label="En ruta" value={String(counts["en-ruta"])} />
        <StatFilter active={status === "entregado"} onClick={() => toggleStatus("entregado")} icon={<Package size={18} />} label="Entregados" value={String(counts.entregado)} />
        <StatFilter active={status === "incidencia"} onClick={() => toggleStatus("incidencia")} icon={<AlertTriangle size={18} />} label="Con incidencia" value={String(counts.incidencia)} hint={counts.incidencia > 0 ? "Requieren atención" : "Sin incidencias"} />
      </div>

      <AdminCard title="Zonas de cobertura">
        <p className="mb-4 rounded-lg bg-[#eef7f0] px-3 py-2.5 text-[12.5px] leading-relaxed text-[#1a4d32] dark:bg-[#1b3427] dark:text-[#c9e6d4]">
          El flete está incluido en el precio de cada artículo: el cliente no paga envío. Las zonas solo definen los plazos de entrega por departamento. Un departamento pertenece a una sola zona; si no está asignado, usa el plazo de “Resto del país”.
        </p>
        <MapaZonas
          zones={displayZones}
          address={settings?.address ?? ""}
          onEditZone={(zoneId) => {
            const index = zones.findIndex((zone) => zone.id === zoneId);
            if (index >= 0) setEditingZone(index);
          }}
        />
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {zones.map((zone, index) => zone.id === "recojo" ? null : (
            <ZoneCard key={zone.id} zone={zone} onEdit={() => setEditingZone(index)} />
          ))}
        </div>
      </AdminCard>

      <div className="grid gap-3 rounded-xl bg-white p-4 shadow-[0_1px_8px_rgba(0,0,0,0.08)] dark:border dark:border-border dark:bg-card dark:shadow-[0_1px_8px_rgba(0,0,0,0.3)] sm:grid-cols-[1fr_190px_180px]">
        <AdminSearch value={query} onChange={setQuery} placeholder="Pedido, cliente, destino o guía..." />
        <FilterSelect label="Filtrar por estado de entrega" value={status} onChange={(value) => void setStatus(value as StatusFilter)} options={STATUS_FILTER_LABEL} />
        <FilterSelect label="Filtrar por método de envío" value={method} onChange={(value) => void setMethod(value as MethodFilter)} options={METHOD_FILTER_LABEL} />
      </div>

      <AdminCard title={`Seguimiento (${filtered.length})`}>
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center gap-2 py-10 text-center">
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#eef3ec] text-primary dark:bg-[#267747]/20 dark:text-[#83c999]">
              <Truck size={18} />
            </span>
            <p className="text-[13px] font-semibold text-[#17251c] dark:text-white">No hay envíos con esos filtros</p>
            <p className="max-w-sm text-[12.5px] text-[#66736a] dark:text-gray-300">Prueba con otro pedido, estado o método de entrega.</p>
          </div>
        ) : (
          <>
            <ul className="space-y-3 lg:hidden">
              {filtered.map((order) => (
                <ShipmentCard
                  key={order.id}
                  order={order}
                  base={base}
                  draft={draftFor(order, form)}
                  busy={savingOrderId === order.id}
                  onPatch={(patch) => patchDraft(order, patch)}
                  onSave={(notify) => void save(order.id, notify)}
                />
              ))}
            </ul>
            <div className="hidden overflow-x-auto lg:block">
              <table className="w-full min-w-[1080px] text-left text-[12.5px]">
                <thead>
                  <tr className="text-[#66736a] dark:text-gray-300">
                    {["Pedido", "Destino", "Transportista", "Seguimiento", "Estado", "Acciones"].map((heading, index) => (
                      <th
                        key={heading}
                        scope="col"
                        className={cn(
                          "bg-[#faf8f1] px-3 py-2.5 font-semibold whitespace-nowrap dark:bg-muted",
                          index === 0 && "rounded-l-lg",
                          index === 5 && "rounded-r-lg text-right",
                        )}
                      >
                        {heading}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#eef0ec] dark:divide-border">
                  {filtered.map((order) => (
                    <ShipmentRow
                      key={order.id}
                      order={order}
                      base={base}
                      draft={draftFor(order, form)}
                      busy={savingOrderId === order.id}
                      onPatch={(patch) => patchDraft(order, patch)}
                      onSave={(notify) => void save(order.id, notify)}
                    />
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
        <p className="mt-4 text-[12px] leading-relaxed text-[#66736a] dark:text-gray-300">
          Los animales vivos se coordinan con transporte especializado, no por paquetería estándar. “Guardar y notificar” avisa al cliente si tiene las notificaciones de pedidos activas.
        </p>
      </AdminCard>

      {editingZone !== null && zones[editingZone] ? (
        <ZoneModal
          key={zones[editingZone].id}
          initial={zones[editingZone]}
          zones={zones}
          onClose={() => {
            setEditingZone(null);
            setZonePreview(null);
          }}
          onPreview={(departments) => {
            const zone = zones[editingZone];
            if (zone) setZonePreview({ id: zone.id, departments });
          }}
          onSave={persistZone}
          saving={savingZone}
        />
      ) : null}
    </div>
  );
}

function StatFilter({
  active,
  onClick,
  icon,
  label,
  value,
  hint,
}: {
  active: boolean;
  onClick: () => void;
  icon: ReactNode;
  label: string;
  value: string;
  hint?: string;
}) {
  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onClick}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onClick();
        }
      }}
      aria-pressed={active}
      className={cn("cursor-pointer rounded-xl text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary", active && "ring-2 ring-primary")}
    >
      <AdminStat icon={icon} label={label} value={value} hint={hint ?? (active ? "Filtro activo" : "Filtrar lista")} />
    </div>
  );
}

function ZoneCard({ zone, onEdit }: { zone: ShippingZone; onEdit: () => void }) {
  const tone = ZONE_TONE[zone.id];
  const Icon = tone.Icon;
  const preview = zone.departments.slice(0, 3);
  const extra = zone.departments.length - preview.length;

  return (
    <article className="relative flex h-full flex-col overflow-hidden rounded-xl border border-[#eef0ec] bg-[#faf8f1]/60 dark:border-border dark:bg-muted/40">
      <span aria-hidden className={cn("absolute inset-y-0 left-0 w-1", tone.bar)} />
      <div className="flex items-start gap-3 p-4 pl-5">
        <span className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-lg", tone.icon)}>
          <Icon size={16} />
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="truncate font-heading text-[14px] font-bold text-[#17251c] dark:text-white">{zone.name}</h3>
          <p className="mt-0.5 text-[12px] text-[#66736a] dark:text-gray-300">{zone.days}</p>
        </div>
        <button
          type="button"
          onClick={onEdit}
          aria-label={`Editar zona ${zone.name}`}
          className="inline-flex shrink-0 items-center gap-1 rounded-lg px-2 py-1.5 text-[12px] font-bold text-[#475467] transition-colors hover:bg-white hover:text-primary dark:text-gray-300 dark:hover:bg-card dark:hover:text-[#a6d7b2]"
        >
          <Pencil size={13} />
          Editar
        </button>
      </div>
      <div className="mt-auto px-4 pb-4 pl-5">
        <div className="flex flex-wrap gap-1.5">
            {preview.map((department) => (
              <span key={department} className="rounded-full bg-white px-2 py-0.5 text-[11px] font-semibold text-[#344054] dark:bg-card dark:text-gray-200">
                {department}
              </span>
            ))}
            {extra > 0 ? (
              <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-semibold text-[#66736a] dark:bg-card dark:text-gray-400">
                +{extra}
              </span>
            ) : null}
            {zone.departments.length === 0 ? (
              <span className="text-[12px] text-[#66736a] dark:text-gray-300">Sin departamentos</span>
            ) : null}
          </div>
      </div>
    </article>
  );
}

function StatusPill({ status }: { status: ShipmentStatus }) {
  const meta = STATUS_META[status];
  return (
    <span className={cn("inline-flex rounded-full px-2 py-0.5 text-[11px] font-bold whitespace-nowrap", meta.pill)}>
      {meta.label}
    </span>
  );
}

function MethodPill({ method }: { method: string }) {
  const pickup = method === "recojo";
  return (
    <span className={cn(
      "inline-flex rounded-full px-2 py-0.5 text-[11px] font-bold whitespace-nowrap",
      pickup
        ? "bg-[#f4f1e4] text-[#6b5018] dark:bg-amber-400/10 dark:text-amber-200"
        : "bg-[#eef3ec] text-[#14663c] dark:bg-[#267747]/20 dark:text-[#a6d7b2]",
    )}>
      {pickup ? "Recojo" : "Nacional"}
    </span>
  );
}

function ShipmentFields({
  order,
  draft,
  onPatch,
  labeled,
}: {
  order: AccountOrder;
  draft: ShipmentDraft;
  onPatch: (patch: Partial<ShipmentDraft>) => void;
  labeled: boolean;
}) {
  const labelClass = labeled
    ? "mb-1 block text-[11px] font-bold text-[#475467] dark:text-gray-300"
    : "sr-only";
  return (
    <>
      <label className="block min-w-0">
        <span className={labelClass}>Transportista</span>
        <input
          value={draft.carrier}
          onChange={(event) => onPatch({ carrier: event.target.value })}
          placeholder="Olva, Shalom…"
          aria-label={`Transportista del pedido ${order.number}`}
          className={`${adminInput} py-1.5`}
        />
      </label>
      <label className="block min-w-0">
        <span className={labelClass}>Seguimiento</span>
        <input
          value={draft.tracking}
          onChange={(event) => onPatch({ tracking: event.target.value })}
          placeholder="N° de guía"
          aria-label={`Número de seguimiento del pedido ${order.number}`}
          className={`${adminInput} py-1.5`}
        />
      </label>
      <label className="block min-w-0">
        <span className={labelClass}>Estado</span>
        <span className="relative block">
          <select
            value={draft.state}
            onChange={(event) => onPatch({ state: event.target.value as ShipmentStatus })}
            aria-label={`Estado de entrega del pedido ${order.number}`}
            className={`${adminInput} appearance-none py-1.5 pr-8`}
          >
            {SHIPMENT_STATUSES.map((item) => (
              <option key={item} value={item}>{STATUS_META[item].label}</option>
            ))}
          </select>
          <ChevronDown size={14} className="pointer-events-none absolute top-1/2 right-2.5 -translate-y-1/2 text-[#66736a] dark:text-gray-300" />
        </span>
      </label>
    </>
  );
}

function ShipmentActions({
  order,
  draft,
  busy,
  onSave,
}: {
  order: AccountOrder;
  draft: ShipmentDraft;
  busy: boolean;
  onSave: (notify: boolean) => void;
}) {
  const dirty = isDirty(order, draft);
  return (
    <div className="flex flex-col gap-1.5 sm:flex-row lg:flex-col lg:items-stretch">
      <GhostButton className="px-3 py-2 text-[12px]" disabled={busy || !dirty} onClick={() => onSave(false)}>
        {busy ? "Guardando..." : "Guardar"}
      </GhostButton>
      <PrimaryButton className="px-3 py-2 text-[12px]" disabled={busy || !dirty} onClick={() => onSave(true)}>
        Guardar y notificar
      </PrimaryButton>
    </div>
  );
}

function ShipmentCard({
  order,
  base,
  draft,
  busy,
  onPatch,
  onSave,
}: {
  order: AccountOrder;
  base: AdminBase;
  draft: ShipmentDraft;
  busy: boolean;
  onPatch: (patch: Partial<ShipmentDraft>) => void;
  onSave: (notify: boolean) => void;
}) {
  const place = destinationOf(order);
  return (
    <li className="rounded-xl border border-[#eef0ec] p-4 dark:border-border">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <Link href={`${base}/pedidos/${order.id}`} className="font-heading text-[15px] font-bold text-primary hover:underline dark:text-[#78c895]">
            #{order.number}
          </Link>
          <p className="truncate text-[13px] font-semibold text-[#17251c] dark:text-white">{order.buyerName}</p>
          <p className="mt-0.5 text-[12px] text-[#66736a] dark:text-gray-300">{place || order.address || "Sin destino"}</p>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1.5">
          <StatusPill status={draft.state} />
          <MethodPill method={order.shippingMethod} />
        </div>
      </div>
      <div className="mt-3 grid gap-3 sm:grid-cols-3">
        <ShipmentFields order={order} draft={draft} onPatch={onPatch} labeled />
      </div>
      <div className="mt-3">
        <ShipmentActions order={order} draft={draft} busy={busy} onSave={onSave} />
      </div>
    </li>
  );
}

function ShipmentRow({
  order,
  base,
  draft,
  busy,
  onPatch,
  onSave,
}: {
  order: AccountOrder;
  base: AdminBase;
  draft: ShipmentDraft;
  busy: boolean;
  onPatch: (patch: Partial<ShipmentDraft>) => void;
  onSave: (notify: boolean) => void;
}) {
  const place = destinationOf(order);
  return (
    <tr className="align-top">
      <td className="px-3 py-3">
        <Link href={`${base}/pedidos/${order.id}`} className="font-bold whitespace-nowrap text-primary hover:underline dark:text-[#78c895]">
          #{order.number}
        </Link>
        <p className="mt-0.5 max-w-[160px] truncate text-[12px] text-[#344054] dark:text-gray-200">{order.buyerName}</p>
        <div className="mt-1.5">
          <MethodPill method={order.shippingMethod} />
        </div>
      </td>
      <td className="max-w-[200px] px-3 py-3 text-[12px] text-[#475467] dark:text-gray-300">
        <p className="line-clamp-2">{place || "Sin destino"}</p>
        {order.shipping === 0 ? (
          <p className="mt-1 font-semibold text-[#14663c] dark:text-[#78c895]">Flete incluido</p>
        ) : (
          <p className="mt-1 font-semibold text-[#17251c] dark:text-white">{formatPEN(order.shipping)}</p>
        )}
      </td>
      <td className="px-3 py-3">
        <input
          value={draft.carrier}
          onChange={(event) => onPatch({ carrier: event.target.value })}
          placeholder="Olva, Shalom…"
          aria-label={`Transportista del pedido ${order.number}`}
          className={`${adminInput} min-w-36 py-1.5`}
        />
      </td>
      <td className="px-3 py-3">
        <input
          value={draft.tracking}
          onChange={(event) => onPatch({ tracking: event.target.value })}
          placeholder="N° de guía"
          aria-label={`Número de seguimiento del pedido ${order.number}`}
          className={`${adminInput} min-w-36 py-1.5`}
        />
      </td>
      <td className="px-3 py-3">
        <div className="flex min-w-44 items-center gap-2">
          <StatusPill status={draft.state} />
          <span className="relative block min-w-0 flex-1">
            <select
              value={draft.state}
              onChange={(event) => onPatch({ state: event.target.value as ShipmentStatus })}
              aria-label={`Estado de entrega del pedido ${order.number}`}
              className={`${adminInput} appearance-none py-1.5 pr-8`}
            >
              {SHIPMENT_STATUSES.map((item) => (
                <option key={item} value={item}>{STATUS_META[item].label}</option>
              ))}
            </select>
            <ChevronDown size={14} className="pointer-events-none absolute top-1/2 right-2.5 -translate-y-1/2 text-[#66736a] dark:text-gray-300" />
          </span>
        </div>
      </td>
      <td className="px-3 py-3">
        <div className="flex justify-end">
          <ShipmentActions order={order} draft={draft} busy={busy} onSave={onSave} />
        </div>
      </td>
    </tr>
  );
}

function FilterSelect<T extends string>({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: T;
  onChange: (value: T) => void;
  options: Record<T, string>;
}) {
  return (
    <span className="relative">
      <select
        value={value}
        onChange={(event) => onChange(event.target.value as T)}
        aria-label={label}
        className="w-full appearance-none rounded-lg border border-[#e5e8e3] bg-[#fafafa] px-3 py-2.5 pr-9 text-[12.5px] font-semibold focus:border-primary focus:outline-none dark:border-border dark:bg-input dark:text-foreground dark:[color-scheme:dark]"
      >
        {(Object.keys(options) as T[]).map((key) => (
          <option key={key} value={key}>{options[key]}</option>
        ))}
      </select>
      <ChevronDown size={14} className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-[#66736a] dark:text-gray-300" />
    </span>
  );
}

function ZoneModal({
  initial,
  zones,
  onClose,
  onSave,
  onPreview,
  saving,
}: {
  initial: ShippingZone;
  zones: ShippingZone[];
  onClose: () => void;
  onSave: (zone: ShippingZone) => void;
  onPreview?: (departments: string[]) => void;
  saving: boolean;
}) {
  const [name, setName] = useState(initial.name);
  const [days, setDays] = useState(initial.days);
  const [departments, setDepartments] = useState(initial.departments);
  const [departmentQuery, setDepartmentQuery] = useState("");

  const needle = fold(departmentQuery.trim());
  const visibleDepartments = PERU_DEPARTMENTS.filter((department) => fold(department).includes(needle));

  const ownerName = (department: string) =>
    zones.find((zone) => zone.id !== initial.id && zone.id !== "recojo" && zone.departments.includes(department) && !departments.includes(department))?.name;

  return (
    <AdminModal title={`Editar ${initial.name}`} onClose={onClose} wide>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          onSave({
            ...initial,
            name: name.trim() || initial.name,
            days: days.trim() || initial.days,
            departments: initial.id === "recojo" ? [] : departments,
          });
        }}
        className="space-y-4"
      >
        <label className="block text-[12.5px] font-bold text-[#17251c] dark:text-white">
          Nombre de la zona
          <input required value={name} onChange={(event) => setName(event.target.value)} className={`${adminInput} mt-1.5`} />
        </label>
        <div className="grid gap-3">
          <label className="block text-[12.5px] font-bold text-[#17251c] dark:text-white">
            Plazo de entrega
            <input value={days} onChange={(event) => setDays(event.target.value)} className={`${adminInput} mt-1.5`} />
          </label>
        </div>

        {initial.id === "recojo" ? (
          <p className="rounded-lg bg-[#f4f1e4] px-3 py-2.5 text-[12.5px] text-[#6b5018] dark:bg-amber-400/10 dark:text-amber-200">
            Esta zona es solo para recojos coordinados. No cubre departamentos.
          </p>
        ) : (
          <fieldset className="space-y-2">
            <legend className="text-[12.5px] font-bold text-[#17251c] dark:text-white">
              Departamentos <span className="font-semibold text-[#66736a] dark:text-gray-300">({departments.length} seleccionados)</span>
            </legend>
            <AdminSearch value={departmentQuery} onChange={setDepartmentQuery} placeholder="Buscar departamento..." />
            <div className="grid max-h-64 grid-cols-1 gap-1.5 overflow-y-auto rounded-xl border border-[#e5e8e3] p-2 sm:grid-cols-2 dark:border-border">
              {visibleDepartments.map((department) => {
                const checked = departments.includes(department);
                const owner = ownerName(department);
                return (
                  <label
                    key={department}
                    className={cn(
                      "flex cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-[12.5px] font-medium transition-colors",
                      checked ? "bg-[#eef7f0] text-[#14663c] dark:bg-[#1b3427] dark:text-[#c9e6d4]" : "hover:bg-[#f4f6f0] dark:hover:bg-muted",
                    )}
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={(event) => {
                          const next = event.target.checked
                            ? [...departments, department]
                            : departments.filter((value) => value !== department);
                          setDepartments(next);
                          onPreview?.(next);
                        }}
                        className="accent-primary"
                      />
                      <span className="truncate">{department}</span>
                    </span>
                    {owner ? <span className="shrink-0 text-[10.5px] font-semibold text-[#929b94] dark:text-gray-400">En {owner}</span> : null}
                  </label>
                );
              })}
              {visibleDepartments.length === 0 ? (
                <p className="col-span-full px-2 py-4 text-center text-[12.5px] text-[#66736a] dark:text-gray-300">Ningún departamento coincide.</p>
              ) : null}
            </div>
            <p className="text-[11.5px] leading-relaxed text-[#66736a] dark:text-gray-300">
              Si marcas un departamento que ya está en otra zona, al guardar pasa a esta y sale de la anterior.
            </p>
          </fieldset>
        )}

        <div className="grid grid-cols-2 gap-2 pt-1">
          <GhostButton onClick={onClose}>Cancelar</GhostButton>
          <PrimaryButton type="submit" disabled={saving}>{saving ? "Guardando..." : "Guardar zona"}</PrimaryButton>
        </div>
      </form>
    </AdminModal>
  );
}
