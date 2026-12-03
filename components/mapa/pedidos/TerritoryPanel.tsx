"use client";

import Link from "next/link";

import { formatPEN } from "@/lib/currency";
import { listDistricts } from "@/lib/geo/ubigeo";
import type { MapLevel } from "@/lib/geo/map-places";
import { HOME_DEPARTMENT, districtTerritoryKey, territoryAmount, type TerritoryAmount } from "@/lib/geo/territory";
import type { TerritoryBuckets } from "./useOrderMapShapes";

const mutedText = "text-[#66736a] dark:text-muted-foreground";
const warning = "mt-2 text-[12.5px] text-[#8a5a12]";

function AmountRow({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="flex justify-between gap-3">
      <dt className={mutedText}>{label}</dt>
      <dd className="font-bold">{value}</dd>
    </div>
  );
}

function AmountList({ amount }: { amount: TerritoryAmount }) {
  return (
    <dl className="mt-3 space-y-1.5 text-[13px]">
      <AmountRow label="Pedidos pagados" value={amount.orders} />
      <AmountRow label="Ventas de artículos" value={formatPEN(amount.revenue)} />
      {amount.pickups > 0 ? <AmountRow label="Recojo coordinado" value={amount.pickups} /> : null}
    </dl>
  );
}

interface TerritoryPanelProps {
  level: MapLevel;
  provinceId: string | null;
  heading: string;
  buckets: TerritoryBuckets;
  selectedAmount: TerritoryAmount;
  zone: { name: string; cost: number; days: string } | null;
  address: string | null;
  pedidosHref: string | null;
  loosePascoOrders: number;
  /** Provincia cuyos distritos se listan (null en el nivel nacional). */
  province: string | null;
  origin: { province: string | null; district: string | null };
  unmappedDistricts: readonly string[];
  onPickDistrict: (district: string) => void;
}

/** Resumen del territorio seleccionado: montos, zona, enlace a pedidos y distritos. */
export function TerritoryPanel(props: TerritoryPanelProps) {
  const { level, provinceId, heading, buckets, selectedAmount, zone, address, pedidosHref, loosePascoOrders, province, origin } = props;
  return (
    <div className="rounded-xl bg-[#faf8f1] p-4 dark:border dark:border-[#304036] dark:bg-[#222e26]">
      <p className="text-[11px] font-bold tracking-[0.12em] text-accent uppercase">
        {level === "distritos" ? provinceId : level === "pasco" ? "Pasco" : "Nacional"}
      </p>
      <p className="mt-1 text-[13px]">
        <span className={mutedText}>Pedidos pagados </span>
        <strong>{buckets.national.orders}</strong>
        <span className={mutedText}> · </span>
        <strong>{formatPEN(buckets.national.revenue)}</strong>
      </p>
      <h3 className="mt-4 font-heading text-[18px] font-bold">{heading}</h3>
      <AmountList amount={selectedAmount} />
      {zone ? (
        <p className={`mt-3 text-[12.5px] ${mutedText}`}>
          Zona {zone.name}: {formatPEN(zone.cost)} · {zone.days}
        </p>
      ) : null}
      {address ? <p className={`mt-2 text-[12.5px] ${mutedText}`}>{address}</p> : null}
      {pedidosHref ? (
        <Link href={pedidosHref} className="mt-4 inline-flex text-[12.5px] font-bold text-primary hover:underline dark:text-[#78c895]">
          Ver estos pedidos
        </Link>
      ) : null}
      {buckets.unrecognized.orders > 0 ? (
        <p className={warning}>
          {buckets.unrecognized.orders} pedido(s) con un departamento que no está en el ubigeo de la tienda. No se pintan en el mapa.
        </p>
      ) : null}
      {level === "pasco" && loosePascoOrders > 0 ? (
        <p className={warning}>
          {loosePascoOrders} pedido(s) de Pasco sin una provincia reconocida. Entran en el total del departamento y no en una provincia.
        </p>
      ) : null}
      {province ? (
        <ul className="mt-3 max-h-52 space-y-1 overflow-y-auto text-[12.5px]">
          {listDistricts(HOME_DEPARTMENT, province).map((item) => {
            const amount = territoryAmount(buckets.pascoByDistrict, districtTerritoryKey(province, item));
            const isOrigin = province === origin.province && item === origin.district;
            return (
              <li key={item} className="odd:bg-white dark:odd:bg-[#1b261f]">
                <button type="button" onClick={() => props.onPickDistrict(item)} className="flex w-full items-center justify-between gap-2 rounded-md px-2 py-1 text-left">
                  <span>
                    {item}
                    {isOrigin ? <span className="ml-1 font-bold text-primary dark:text-[#78c895]">Base</span> : null}
                    {props.unmappedDistricts.includes(item) ? <span className="ml-1 text-[11px] text-[#66736a]">Sin contorno</span> : null}
                  </span>
                  <span className="whitespace-nowrap font-semibold">{amount.orders} · {formatPEN(amount.revenue)}</span>
                </button>
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}
