import { Truck } from "lucide-react";
import type { AccountOrder } from "@/lib/store/account-store";
import { cn } from "@/lib/utils";
import { ShipmentCard, ShipmentRow } from "./ShipmentItems";
import { draftFor, type ShipmentDraft } from "./shipmentMeta";

const HEADINGS = ["Pedido", "Destino", "Transportista", "Seguimiento", "Estado", "Acciones"];

interface ShipmentListProps {
  orders: AccountOrder[];
  form: Record<string, ShipmentDraft>;
  savingOrderId: string | null;
  onPatch: (order: AccountOrder, patch: Partial<ShipmentDraft>) => void;
  onSave: (orderId: string, notify: boolean) => void;
}

export function ShipmentList({ orders, form, savingOrderId, onPatch, onSave }: ShipmentListProps) {
  if (orders.length === 0) {
    return (
      <div className="flex flex-col items-center gap-2 py-10 text-center">
        <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#eef3ec] text-primary dark:bg-[#267747]/20 dark:text-[#83c999]">
          <Truck size={18} />
        </span>
        <p className="text-[13px] font-semibold text-[#17251c] dark:text-white">No hay envíos con esos filtros</p>
        <p className="max-w-sm text-[12.5px] text-[#66736a] dark:text-gray-300">Prueba con otro pedido, estado o método de entrega.</p>
      </div>
    );
  }

  const itemProps = (order: AccountOrder) => ({
    order,
    draft: draftFor(order, form),
    busy: savingOrderId === order.id,
    onPatch: (patch: Partial<ShipmentDraft>) => onPatch(order, patch),
    onSave: (notify: boolean) => onSave(order.id, notify),
  });

  return (
    <>
      <ul className="space-y-3 lg:hidden">
        {orders.map((order) => <ShipmentCard key={order.id} {...itemProps(order)} />)}
      </ul>
      <div className="hidden overflow-x-auto lg:block">
        <table className="w-full min-w-[1080px] text-left text-[12.5px]">
          <thead>
            <tr className="text-[#66736a] dark:text-gray-300">
              {HEADINGS.map((heading, index) => (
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
            {orders.map((order) => <ShipmentRow key={order.id} {...itemProps(order)} />)}
          </tbody>
        </table>
      </div>
    </>
  );
}
