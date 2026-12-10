import { ChevronDown } from "lucide-react";
import { GhostButton, PrimaryButton, adminInput } from "@/components/admin";
import { isClosedOrder } from "@/lib/orders/order-rules";
import type { AccountOrder, ShipmentStatus } from "@/lib/store/account-store";
import { SHIPMENT_STATUSES, STATUS_META, isDirty, type ShipmentDraft } from "./shipmentMeta";

export type PatchDraft = (patch: Partial<ShipmentDraft>) => void;

export const CARRIER_PLACEHOLDER = "Olva, Shalom…";
export const TRACKING_PLACEHOLDER = "N° de guía";

export function carrierLabel(order: AccountOrder): string {
  return `Transportista del pedido ${order.number}`;
}

export function trackingLabel(order: AccountOrder): string {
  return `Número de seguimiento del pedido ${order.number}`;
}

/** En un pedido entregado el envío solo puede pasar a incidencia de postventa (o volver a entregado). */
const CLOSED_SHIPMENT_STATES: ReadonlySet<ShipmentStatus> = new Set(["entregado", "incidencia"]);
const CLOSED_HINT = "Pedido entregado: el transportista y la guía ya no se pueden editar.";

/** Select de estado de entrega con el chevron decorativo (compartido por tarjeta y fila). */
export function ShipmentStateSelect({ order, draft, onPatch }: { order: AccountOrder; draft: ShipmentDraft; onPatch: PatchDraft }) {
  const closed = isClosedOrder(order);
  return (
    <>
      <select
        value={draft.state}
        onChange={(event) => onPatch({ state: event.target.value as ShipmentStatus })}
        aria-label={`Estado de entrega del pedido ${order.number}`}
        className={`${adminInput} appearance-none py-1.5 pr-8`}
      >
        {SHIPMENT_STATUSES.map((item) => (
          <option key={item} value={item} disabled={closed && !CLOSED_SHIPMENT_STATES.has(item)}>{STATUS_META[item].label}</option>
        ))}
      </select>
      <ChevronDown size={14} className="pointer-events-none absolute top-1/2 right-2.5 -translate-y-1/2 text-[#66736a] dark:text-gray-300" />
    </>
  );
}

export function ShipmentFields({ order, draft, onPatch }: { order: AccountOrder; draft: ShipmentDraft; onPatch: PatchDraft }) {
  const labelClass = "mb-1 block text-[11px] font-bold text-[#475467] dark:text-gray-300";
  const closed = isClosedOrder(order);
  return (
    <>
      <label className="block min-w-0">
        <span className={labelClass}>Transportista</span>
        <input
          value={draft.carrier}
          onChange={(event) => onPatch({ carrier: event.target.value })}
          placeholder={CARRIER_PLACEHOLDER}
          aria-label={carrierLabel(order)}
          disabled={closed}
          title={closed ? CLOSED_HINT : undefined}
          className={`${adminInput} py-1.5`}
        />
      </label>
      <label className="block min-w-0">
        <span className={labelClass}>Seguimiento</span>
        <input
          value={draft.tracking}
          onChange={(event) => onPatch({ tracking: event.target.value })}
          placeholder={TRACKING_PLACEHOLDER}
          aria-label={trackingLabel(order)}
          disabled={closed}
          title={closed ? CLOSED_HINT : undefined}
          className={`${adminInput} py-1.5`}
        />
      </label>
      <label className="block min-w-0">
        <span className={labelClass}>Estado</span>
        <span className="relative block">
          <ShipmentStateSelect order={order} draft={draft} onPatch={onPatch} />
        </span>
      </label>
    </>
  );
}

export function ShipmentActions({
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
