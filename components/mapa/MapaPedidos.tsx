"use client";

import { useMemo, useState } from "react";

import { ADMIN_BASE } from "@/lib/admin/navigation";
import {
  activateMapSelection,
  jumpToMapPlace,
  listMapPlaces,
  openMapLevel,
  pedidosTerritoryHref,
  type MapLevel,
} from "@/lib/geo/map-places";
import { pascoProvinces, peruDepartments } from "@/lib/geo/peru-paths";
import {
  HOME_DEPARTMENT,
  bucketTerritory,
  emptyTerritoryAmount,
  originFromAddress,
  pascoDisplayName,
  territoryAmount,
  zoneForDepartment,
} from "@/lib/geo/territory";
import { useAdminSite } from "@/lib/site/use-site";
import { MapaPeru } from "./MapaPeru";
import { TerritoryPanel } from "./pedidos/TerritoryPanel";
import { selectedAmountOf, useOrderMapShapes, type ColorMode } from "./pedidos/useOrderMapShapes";
import { useDarkMap } from "./use-dark-map";

export interface MapOrderPoint {
  department: string;
  province: string;
  district: string;
  revenue: number;
  pickup: boolean;
}

type MapNavigation = { level: MapLevel; provinceId: string | null; selectedId: string | null };

const COLOR_MODES = [["pedidos", "Pedidos"], ["zonas", "Zonas de envío"]] as const;
const muted = "text-[#66736a] dark:text-muted-foreground";

export function MapaPedidos({ points, periodLabel, category, loading }: {
  points: MapOrderPoint[];
  periodLabel: string;
  category: string;
  loading: boolean;
}) {
  const { settings, isLoading: settingsLoading, error: settingsError } = useAdminSite();
  const zones = useMemo(() => settings?.shippingZones ?? [], [settings?.shippingZones]);
  const address = settings?.address ?? "";
  const dark = useDarkMap();
  const origin = originFromAddress(address);
  const places = useMemo(() => listMapPlaces(address), [address]);
  const [level, setLevel] = useState<MapLevel>("nacional");
  const [provinceId, setProvinceId] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(HOME_DEPARTMENT);
  const [colorMode, setColorMode] = useState<ColorMode>("pedidos");
  const buckets = useMemo(() => bucketTerritory(points), [points]);
  const { shapes, maxRevenue, districtAtlas } = useOrderMapShapes({ level, provinceId, colorMode, buckets, zones, dark, address });

  const apply = (next: MapNavigation) => {
    setLevel(next.level);
    setProvinceId(next.provinceId);
    setSelectedId(next.selectedId);
  };
  const atlas = level === "nacional" ? peruDepartments : level === "pasco" ? pascoProvinces : districtAtlas ?? pascoProvinces;
  const zoneDepartment = level === "nacional" ? selectedId : HOME_DEPARTMENT;
  const province = level === "pasco" ? selectedId : provinceId;
  const district = level === "distritos" ? selectedId : null;
  const homeName = pascoDisplayName(address);
  const placedInProvinces = [...buckets.pascoByProvince.values()].reduce(
    (total, amount) => ({ orders: total.orders + amount.orders, revenue: total.revenue + amount.revenue, pickups: total.pickups + amount.pickups }),
    emptyTerritoryAmount(),
  );
  const heading = level === "distritos"
    ? (district ?? "Selecciona un distrito")
    : level === "nacional"
      ? (selectedId === HOME_DEPARTMENT ? homeName : selectedId ?? "Selecciona un departamento")
      : (province ?? "Selecciona una provincia");
  const pedidosHref = zoneDepartment
    ? pedidosTerritoryHref(ADMIN_BASE, { department: zoneDepartment, province: level === "nacional" ? null : province, district })
    : null;

  return (
    <section className="rounded-xl bg-white p-5 shadow-[0_1px_8px_rgba(0,0,0,0.08)] dark:border dark:border-border dark:bg-card dark:shadow-[0_1px_8px_rgba(0,0,0,0.3)]" aria-label="Ventas por territorio">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-heading text-[16px] font-bold text-[#17251c] dark:text-white">Ventas por territorio</h2>
          <p className={`mt-1 text-[12px] ${muted}`}>
            {periodLabel} · {category}. Solo pedidos pagados y no cancelados. El monto es la venta de artículos, igual que el gráfico.
          </p>
        </div>
        <div className="flex rounded-lg bg-[#f3f1e8] p-1 dark:bg-[#1b261f]" role="tablist" aria-label="Dato del color">
          {COLOR_MODES.map(([value, label]) => (
            <button
              key={value}
              type="button"
              role="tab"
              aria-selected={colorMode === value}
              onClick={() => setColorMode(value)}
              className={`rounded-md px-3 py-1.5 text-[12.5px] font-bold ${colorMode === value ? "bg-primary text-white" : muted}`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {loading && points.length === 0 ? (
        <p className={`text-[13px] ${muted}`}>Cargando pedidos…</p>
      ) : (
        <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_300px]">
          <div>
            <MapaPeru
              level={level}
              atlas={atlas}
              shapes={shapes}
              places={places}
              selectedId={selectedId}
              emphasisId={level === "nacional" ? origin.department : level === "pasco" ? origin.province : origin.province === provinceId ? origin.district : null}
              provinceName={provinceId}
              showCallao
              onSelect={setSelectedId}
              onDrill={(id) => apply(activateMapSelection({ level, provinceId, selectedId }, id, origin))}
              onLevelChange={(next) => apply(openMapLevel(next, origin))}
              onJump={(place) => apply(jumpToMapPlace(place))}
            />
            <p className={`mt-3 text-[12px] ${muted}`}>
              {colorMode === "pedidos"
                ? (maxRevenue > 0 ? "El verde más intenso concentra más ventas en este período. El crema no tiene pedidos." : "No hay ventas pagadas en este período.")
                : `Los colores son las zonas de envío guardadas. El borde dorado es ${origin.department === HOME_DEPARTMENT ? homeName : origin.department}.`}
              {settingsLoading ? " Cargando zonas…" : ""}
              {settingsError ? " No se pudieron cargar las zonas guardadas." : ""}
            </p>
          </div>
          <TerritoryPanel
            level={level}
            provinceId={provinceId}
            heading={heading}
            buckets={buckets}
            selectedAmount={selectedAmountOf(level, selectedId, provinceId, buckets)}
            zone={zoneDepartment ? zoneForDepartment(zoneDepartment, zones) : null}
            address={(selectedId === HOME_DEPARTMENT || level !== "nacional") && settings?.address ? settings.address : null}
            pedidosHref={pedidosHref}
            loosePascoOrders={territoryAmount(buckets.byDepartment, HOME_DEPARTMENT).orders - placedInProvinces.orders}
            province={province && level !== "nacional" ? province : null}
            origin={origin}
            unmappedDistricts={districtAtlas?.unmapped ?? []}
            onPickDistrict={(item) => {
              if (!province) return;
              apply(level === "distritos"
                ? { level, provinceId, selectedId: item }
                : activateMapSelection({ level: "pasco", provinceId: null, selectedId: province }, province, origin));
            }}
          />
        </div>
      )}
    </section>
  );
}
