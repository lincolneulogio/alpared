import type { ShipmentStatus } from "@/lib/store/account-store";
import { cn } from "@/lib/utils";
import { STATUS_META } from "./shipmentMeta";

const PILL_BASE = "inline-flex rounded-full px-2 py-0.5 text-[11px] font-bold whitespace-nowrap";

export function StatusPill({ status }: { status: ShipmentStatus }) {
  const meta = STATUS_META[status];
  return <span className={cn(PILL_BASE, meta.pill)}>{meta.label}</span>;
}

export function MethodPill({ method }: { method: string }) {
  const pickup = method === "recojo";
  return (
    <span className={cn(
      PILL_BASE,
      pickup
        ? "bg-[#f4f1e4] text-[#6b5018] dark:bg-amber-400/10 dark:text-amber-200"
        : "bg-[#eef3ec] text-[#14663c] dark:bg-[#267747]/20 dark:text-[#a6d7b2]",
    )}>
      {pickup ? "Recojo" : "Nacional"}
    </span>
  );
}
