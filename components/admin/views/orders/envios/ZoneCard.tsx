import { MapPin, Package, Pencil, Store, Truck } from "lucide-react";
import type { ShippingZone, ShippingZoneId } from "@/lib/site/types";
import { cn } from "@/lib/utils";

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

export function ZoneCard({ zone, onEdit }: { zone: ShippingZone; onEdit: () => void }) {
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
