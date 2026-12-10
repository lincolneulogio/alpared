"use client";

import { AlertTriangle, Clock, Package, Truck } from "lucide-react";
import { useQueryState, parseAsInteger, parseAsString, parseAsStringEnum } from "nuqs";
import { AdminCard, AdminSearch } from "@/components/admin";
import type { ShipmentStatus } from "@/lib/store/account-store";
import { FilterSelect } from "./orders/FilterSelect";
import { ShipmentList } from "./orders/envios/ShipmentList";
import { StatFilter } from "./orders/envios/StatFilter";
import { ZoneModal } from "./orders/envios/ZoneModal";
import { ZonesCard } from "./orders/envios/ZonesCard";
import {
  METHOD_FILTER_LABEL,
  SHIPMENT_STATUSES,
  STATUS_FILTER_LABEL,
  type MethodFilter,
  type StatusFilter,
} from "./orders/envios/shipmentMeta";
import { useShipmentDrafts } from "./orders/envios/useShipmentDrafts";
import { useShippingZones } from "./orders/envios/useShippingZones";
import { Pager } from "./orders/Pager";
import { useAdminOrderPage, useAdminOrderSummary } from "./orders/useAdminOrders";
import { useDebouncedValue } from "./orders/useDebouncedValue";

const PAGE_SIZE = 20;
const NO_COUNTS: Record<ShipmentStatus, number> = { pendiente: 0, preparando: 0, "en-ruta": 0, entregado: 0, incidencia: 0 };

export function EnviosView() {
  const [query, setQuery] = useQueryState("q", parseAsString.withDefault(""));
  const [status, setStatus] = useQueryState(
    "estado",
    parseAsStringEnum<StatusFilter>(["todos", ...SHIPMENT_STATUSES]).withDefault("todos"),
  );
  const [method, setMethod] = useQueryState(
    "metodo",
    parseAsStringEnum<MethodFilter>(["todos", "nacional", "recojo"]).withDefault("todos"),
  );

  const [pageIndex, setPageIndex] = useQueryState("page", parseAsInteger.withDefault(0));
  const search = useDebouncedValue(query);
  const { orders, total } = useAdminOrderPage({
    scope: "shipping",
    q: search.trim() || undefined,
    excludeCancelled: true,
    shipmentStatus: status === "todos" ? undefined : status,
    shippingMethod: method === "todos" ? undefined : method,
    page: pageIndex + 1,
    pageSize: PAGE_SIZE,
  });
  const { summary } = useAdminOrderSummary(true, "shipping");
  const counts = summary?.byShipment ?? NO_COUNTS;

  const zonesState = useShippingZones();
  const { zones, editingZone } = zonesState;
  const { form, savingOrderId, patchDraft, save } = useShipmentDrafts(orders);

  const toggleStatus = (next: ShipmentStatus) => {
    void setStatus(status === next ? "todos" : next);
    void setPageIndex(0);
  };

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatFilter active={status === "pendiente"} onClick={() => toggleStatus("pendiente")} icon={<Clock size={18} />} label="Pendientes de despacho" value={String(counts.pendiente)} />
        <StatFilter active={status === "en-ruta"} onClick={() => toggleStatus("en-ruta")} icon={<Truck size={18} />} label="En ruta" value={String(counts["en-ruta"])} />
        <StatFilter active={status === "entregado"} onClick={() => toggleStatus("entregado")} icon={<Package size={18} />} label="Entregados" value={String(counts.entregado)} />
        <StatFilter active={status === "incidencia"} onClick={() => toggleStatus("incidencia")} icon={<AlertTriangle size={18} />} label="Con incidencia" value={String(counts.incidencia)} hint={counts.incidencia > 0 ? "Requieren atención" : "Sin incidencias"} />
      </div>

      <ZonesCard
        zones={zones}
        displayZones={zonesState.displayZones}
        address={zonesState.address}
        onEditZone={zonesState.setEditingZone}
      />

      <div className="grid gap-3 rounded-xl bg-white p-4 shadow-[0_1px_8px_rgba(0,0,0,0.08)] dark:border dark:border-border dark:bg-card dark:shadow-[0_1px_8px_rgba(0,0,0,0.3)] sm:grid-cols-[1fr_190px_180px]">
        <AdminSearch value={query} onChange={(value) => { void setQuery(value); void setPageIndex(0); }} placeholder="Pedido, cliente, destino o guía..." />
        <FilterSelect label="Filtrar por estado de entrega" value={status} onChange={(value) => { void setStatus(value); void setPageIndex(0); }} options={STATUS_FILTER_LABEL} />
        <FilterSelect label="Filtrar por método de envío" value={method} onChange={(value) => { void setMethod(value); void setPageIndex(0); }} options={METHOD_FILTER_LABEL} />
      </div>

      <AdminCard title={`Seguimiento (${total})`}>
        <ShipmentList orders={orders} form={form} savingOrderId={savingOrderId} onPatch={patchDraft} onSave={(orderId, notify) => void save(orderId, notify)} />
        <Pager pageIndex={pageIndex} pageSize={PAGE_SIZE} total={total} noun="envíos" onPageChange={(next) => void setPageIndex(next)} />
        <p className="mt-4 text-[12px] leading-relaxed text-[#66736a] dark:text-gray-300">
          Los animales vivos se coordinan con transporte especializado, no por paquetería estándar. “Guardar y notificar” avisa al cliente si tiene las notificaciones de pedidos activas.
        </p>
      </AdminCard>

      {editingZone !== null && zones[editingZone] ? (
        <ZoneModal
          key={zones[editingZone].id}
          initial={zones[editingZone]}
          zones={zones}
          onClose={zonesState.closeEditor}
          onPreview={zonesState.previewDepartments}
          onSave={zonesState.persistZone}
          saving={zonesState.savingZone}
        />
      ) : null}
    </div>
  );
}
