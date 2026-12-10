import Link from "next/link";
import { formatPEN } from "@/components/cart/CartContext";
import { adminInput } from "@/components/admin";
import { adminHref } from "@/lib/admin/navigation";
import { isClosedOrder } from "@/lib/orders/order-rules";
import type { AccountOrder } from "@/lib/store/account-store";
import {
  CARRIER_PLACEHOLDER,
  ShipmentActions,
  ShipmentFields,
  ShipmentStateSelect,
  TRACKING_PLACEHOLDER,
  carrierLabel,
  trackingLabel,
  type PatchDraft,
} from "./ShipmentFields";
import { MethodPill, StatusPill } from "./ShipmentPills";
import { destinationOf, type ShipmentDraft } from "./shipmentMeta";

export interface ShipmentItemProps {
  order: AccountOrder;
  draft: ShipmentDraft;
  busy: boolean;
  onPatch: PatchDraft;
  onSave: (notify: boolean) => void;
}

export function ShipmentCard({ order, draft, busy, onPatch, onSave }: ShipmentItemProps) {
  const place = destinationOf(order);
  return (
    <li className="rounded-xl border border-[#eef0ec] p-4 dark:border-border">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <Link href={`${adminHref("/pedidos")}/${order.id}`} className="font-heading text-[15px] font-bold text-primary hover:underline dark:text-[#78c895]">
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
        <ShipmentFields order={order} draft={draft} onPatch={onPatch} />
      </div>
      <div className="mt-3">
        <ShipmentActions order={order} draft={draft} busy={busy} onSave={onSave} />
      </div>
    </li>
  );
}

export function ShipmentRow({ order, draft, busy, onPatch, onSave }: ShipmentItemProps) {
  const place = destinationOf(order);
  return (
    <tr className="align-top">
      <td className="px-3 py-3">
        <Link href={`${adminHref("/pedidos")}/${order.id}`} className="font-bold whitespace-nowrap text-primary hover:underline dark:text-[#78c895]">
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
          placeholder={CARRIER_PLACEHOLDER}
          aria-label={carrierLabel(order)}
          disabled={isClosedOrder(order)}
          className={`${adminInput} min-w-36 py-1.5`}
        />
      </td>
      <td className="px-3 py-3">
        <input
          value={draft.tracking}
          onChange={(event) => onPatch({ tracking: event.target.value })}
          placeholder={TRACKING_PLACEHOLDER}
          aria-label={trackingLabel(order)}
          disabled={isClosedOrder(order)}
          className={`${adminInput} min-w-36 py-1.5`}
        />
      </td>
      <td className="px-3 py-3">
        <div className="flex min-w-44 items-center gap-2">
          <StatusPill status={draft.state} />
          <span className="relative block min-w-0 flex-1">
            <ShipmentStateSelect order={order} draft={draft} onPatch={onPatch} />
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
