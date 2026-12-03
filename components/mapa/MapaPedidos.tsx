"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { formatPEN } from "@/lib/currency";
import { listDistricts } from "@/lib/geo/ubigeo";
import { pascoDistricts, pascoProvinces, peruDepartments } from "@/lib/geo/peru-paths";
import {
  activateMapSelection,
  jumpToMapPlace,
  listMapPlaces,
  openMapLevel,
  pedidosTerritoryHref,
  type MapLevel,
} from "@/lib/geo/map-places";
import {
  HOME_DEPARTMENT,
  bucketTerritory,
  districtTerritoryKey,
  emptyTerritoryAmount,
  originFromAddress,
  pascoDisplayName,
  territoryAmount,
  zoneForDepartment,
  type TerritoryAmount,
} from "@/lib/geo/territory";
import { PERU_DEPARTMENTS } from "@/lib/site/types";
import { useAdminSite } from "@/lib/site/use-site";
import type { AdminBase } from "@/components/admin";
import { revenueFill, zoneFill } from "./colors";
import { MapaPeru, type MapShape } from "./MapaPeru";
import { useDarkMap } from "./use-dark-map";

export interface MapOrderPoint {
  department: string;
  province: string;
  district: string;
  revenue: number;
  pickup: boolean;
}

type ColorMode = "pedidos" | "zonas";

export function MapaPedidos({
  points,
  periodLabel,
  category,
  loading,
  base,
}: {
  points: MapOrderPoint[];
  periodLabel: string;
  category: string;
  loading: boolean;
  base: AdminBase;
}) {
  const { settings, isLoading: settingsLoading, error: settingsError } = useAdminSite();
  const zones = useMemo(() => settings?.shippingZones ?? [], [settings?.shippingZones]);
  const dark = useDarkMap();
  const origin = originFromAddress(settings?.address ?? "");
  const places = useMemo(() => listMapPlaces(settings?.address ?? ""), [settings?.address]);
  const [level, setLevel] = useState<MapLevel>("nacional");
  const [provinceId, setProvinceId] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(HOME_DEPARTMENT);
  const [colorMode, setColorMode] = useState<ColorMode>("pedidos");
  const navigation = { level, provinceId, selectedId };

  const buckets = useMemo(() => bucketTerritory(points), [points]);

  const maxRevenue = Math.max(0, ...PERU_DEPARTMENTS.map((department) => territoryAmount(buckets.byDepartment, department).revenue));
  const maxProvinceRevenue = Math.max(0, ...pascoProvinces.regions.map((region) => territoryAmount(buckets.pascoByProvince, region.id).revenue));
  const districtAtlas = provinceId ? pascoDistricts[provinceId] : undefined;
  const maxDistrictRevenue = Math.max(
    0,
    ...(districtAtlas?.regions ?? []).map((region) => territoryAmount(buckets.pascoByDistrict, districtTerritoryKey(provinceId ?? "", region.id)).revenue),
  );

  const shapes = useMemo<MapShape[]>(() => {
    const zoneColor = (department: string) => {
      const zone = zoneForDepartment(department, zones);
      return zone ? zoneFill(zone.id, dark) : (dark ? "#243029" : "#efe8d4");
    };
    if (level === "distritos" && provinceId && districtAtlas) {
      return districtAtlas.regions.map((region) => {
        const amount = territoryAmount(buckets.pascoByDistrict, districtTerritoryKey(provinceId, region.id));
        return {
          id: region.id,
          fill: colorMode === "zonas" ? zoneColor(HOME_DEPARTMENT) : revenueFill(amount.revenue, maxDistrictRevenue, dark),
          title: region.id,
          tooltip: colorMode === "zonas" ? zoneTooltip(HOME_DEPARTMENT, zones) : tooltipForAmount(amount),
        };
      });
    }
    if (level === "pasco") {
      return pascoProvinces.regions.map((region) => {
        const amount = territoryAmount(buckets.pascoByProvince, region.id);
        return {
          id: region.id,
          fill: colorMode === "zonas" ? zoneColor(HOME_DEPARTMENT) : revenueFill(amount.revenue, maxProvinceRevenue, dark),
          title: region.id,
          tooltip: colorMode === "zonas" ? zoneTooltip(HOME_DEPARTMENT, zones) : tooltipForAmount(amount),
        };
      });
    }
    return peruDepartments.regions.map((region) => {
      const amount = territoryAmount(buckets.byDepartment, region.id);
      return {
        id: region.id,
        fill: colorMode === "zonas" ? zoneColor(region.id) : revenueFill(amount.revenue, maxRevenue, dark),
        title: region.id === HOME_DEPARTMENT ? pascoDisplayName(settings?.address ?? "") : region.id,
        tooltip: colorMode === "zonas" ? zoneTooltip(region.id, zones) : tooltipForAmount(amount),
      };
    });
  }, [buckets, colorMode, dark, districtAtlas, level, maxDistrictRevenue, maxProvinceRevenue, maxRevenue, provinceId, settings?.address, zones]);

  const atlas = level === "nacional" ? peruDepartments : level === "pasco" ? pascoProvinces : districtAtlas ?? pascoProvinces;
  const selectedAmount = selectedAmountOf(level, selectedId, provinceId, buckets);
  const zoneDepartment = level === "nacional" ? selectedId : HOME_DEPARTMENT;
  const zone = zoneDepartment ? zoneForDepartment(zoneDepartment, zones) : null;
  const province = level === "pasco" ? selectedId : provinceId;
  const district = level === "distritos" ? selectedId : null;
  const pascoAmount = territoryAmount(buckets.byDepartment, HOME_DEPARTMENT);
  const placedInProvinces = [...buckets.pascoByProvince.values()].reduce(
    (total, amount) => ({
      orders: total.orders + amount.orders,
      revenue: total.revenue + amount.revenue,
      pickups: total.pickups + amount.pickups,
    }),
    emptyTerritoryAmount(),
  );
  const loosePascoOrders = pascoAmount.orders - placedInProvinces.orders;
  const apply = (next: { level: MapLevel; provinceId: string | null; selectedId: string | null }) => {
    setLevel(next.level);
    setProvinceId(next.provinceId);
    setSelectedId(next.selectedId);
  };
  const pedidosHref = zoneDepartment
    ? pedidosTerritoryHref(base, {
        department: zoneDepartment,
        province: level === "nacional" ? null : province,
        district,
      })
    : null;

  return (
    <section className="rounded-xl bg-white p-5 shadow-[0_1px_8px_rgba(0,0,0,0.08)] dark:border dark:border-border dark:bg-card dark:shadow-[0_1px_8px_rgba(0,0,0,0.3)]" aria-label="Ventas por territorio">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-heading text-[16px] font-bold text-[#17251c] dark:text-white">Ventas por territorio</h2>
          <p className="mt-1 text-[12px] text-[#66736a] dark:text-muted-foreground">
            {periodLabel} · {category}. Solo pedidos pagados y no cancelados. El monto es la venta de artículos, igual que el gráfico.
          </p>
        </div>
        <div className="flex rounded-lg bg-[#f3f1e8] p-1 dark:bg-[#1b261f]" role="tablist" aria-label="Dato del color">
          {([
            ["pedidos", "Pedidos"],
            ["zonas", "Zonas de envío"],
          ] as const).map(([value, label]) => (
            <button
              key={value}
              type="button"
              role="tab"
              aria-selected={colorMode === value}
              onClick={() => setColorMode(value)}
              className={`rounded-md px-3 py-1.5 text-[12.5px] font-bold ${colorMode === value ? "bg-primary text-white" : "text-[#66736a] dark:text-muted-foreground"}`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {loading && points.length === 0 ? (
        <p className="text-[13px] text-[#66736a] dark:text-muted-foreground">Cargando pedidos…</p>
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
              onDrill={(id) => apply(activateMapSelection(navigation, id, origin))}
              onLevelChange={(next) => apply(openMapLevel(next, origin))}
              onJump={(place) => apply(jumpToMapPlace(place))}
            />
            <p className="mt-3 text-[12px] text-[#66736a] dark:text-muted-foreground">
              {colorMode === "pedidos"
                ? (maxRevenue > 0 ? "El verde más intenso concentra más ventas en este período. El crema no tiene pedidos." : "No hay ventas pagadas en este período.")
                : `Los colores son las zonas de envío guardadas. El borde dorado es ${origin.department === HOME_DEPARTMENT ? pascoDisplayName(settings?.address ?? "") : origin.department}.`}
              {settingsLoading ? " Cargando zonas…" : ""}
              {settingsError ? " No se pudieron cargar las zonas guardadas." : ""}
            </p>
          </div>
          <div className="rounded-xl bg-[#faf8f1] p-4 dark:border dark:border-[#304036] dark:bg-[#222e26]">
            <p className="text-[11px] font-bold tracking-[0.12em] text-accent uppercase">
              {level === "distritos" ? provinceId : level === "pasco" ? "Pasco" : "Nacional"}
            </p>
            <p className="mt-1 text-[13px]">
              <span className="text-[#66736a] dark:text-muted-foreground">Pedidos pagados </span>
              <strong>{buckets.national.orders}</strong>
              <span className="text-[#66736a] dark:text-muted-foreground"> · </span>
              <strong>{formatPEN(buckets.national.revenue)}</strong>
            </p>
            <h3 className="mt-4 font-heading text-[18px] font-bold">
              {level === "distritos"
                ? (district ?? "Selecciona un distrito")
                : level === "nacional"
                  ? (selectedId === HOME_DEPARTMENT ? pascoDisplayName(settings?.address ?? "") : selectedId ?? "Selecciona un departamento")
                  : (province ?? "Selecciona una provincia")}
            </h3>
            <AmountList amount={selectedAmount} />
            {zone ? (
              <p className="mt-3 text-[12.5px] text-[#66736a] dark:text-muted-foreground">
                Zona {zone.name}: {formatPEN(zone.cost)} · {zone.days}
              </p>
            ) : null}
            {(selectedId === HOME_DEPARTMENT || level !== "nacional") && settings?.address ? (
              <p className="mt-2 text-[12.5px] text-[#66736a] dark:text-muted-foreground">{settings.address}</p>
            ) : null}
            {pedidosHref ? (
              <Link href={pedidosHref} className="mt-4 inline-flex text-[12.5px] font-bold text-primary hover:underline dark:text-[#78c895]">
                Ver estos pedidos
              </Link>
            ) : null}
            {buckets.unrecognized.orders > 0 ? (
              <p className="mt-2 text-[12.5px] text-[#8a5a12]">
                {buckets.unrecognized.orders} pedido(s) con un departamento que no está en el ubigeo de la tienda. No se pintan en el mapa.
              </p>
            ) : null}
            {level === "pasco" && loosePascoOrders > 0 ? (
              <p className="mt-2 text-[12.5px] text-[#8a5a12]">
                {loosePascoOrders} pedido(s) de Pasco sin una provincia reconocida. Entran en el total del departamento y no en una provincia.
              </p>
            ) : null}
            {province && level !== "nacional" ? (
              <ul className="mt-3 max-h-52 space-y-1 overflow-y-auto text-[12.5px]">
                {listDistricts(HOME_DEPARTMENT, province).map((item) => {
                  const amount = territoryAmount(buckets.pascoByDistrict, districtTerritoryKey(province, item));
                  const isOrigin = province === origin.province && item === origin.district;
                  const missing = districtAtlas?.unmapped?.includes(item);
                  return (
                    <li key={item} className="odd:bg-white dark:odd:bg-[#1b261f]">
                      <button
                        type="button"
                        onClick={() => apply(level === "distritos"
                          ? { level, provinceId, selectedId: item }
                          : activateMapSelection({ level: "pasco", provinceId: null, selectedId: province }, province, origin))}
                        className="flex w-full items-center justify-between gap-2 rounded-md px-2 py-1 text-left"
                      >
                        <span>
                          {item}
                          {isOrigin ? <span className="ml-1 font-bold text-primary dark:text-[#78c895]">Base</span> : null}
                          {missing ? <span className="ml-1 text-[11px] text-[#66736a]">Sin contorno</span> : null}
                        </span>
                        <span className="whitespace-nowrap font-semibold">{amount.orders} · {formatPEN(amount.revenue)}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            ) : null}
          </div>
        </div>
      )}
    </section>
  );
}

function zoneTooltip(department: string, zones: Parameters<typeof zoneForDepartment>[1]): string {
  const zone = zoneForDepartment(department, zones);
  return zone ? `${zone.name} · ${formatPEN(zone.cost)} · ${zone.days}` : "Zona de envío no disponible";
}

function tooltipForAmount(amount: TerritoryAmount): string {
  if (amount.orders === 0) return "Sin pedidos pagados";
  return `${amount.orders} pedidos · ${formatPEN(amount.revenue)}`;
}

function selectedAmountOf(
  level: MapLevel,
  selectedId: string | null,
  provinceId: string | null,
  buckets: ReturnType<typeof bucketTerritory>,
): TerritoryAmount {
  if (!selectedId) return emptyTerritoryAmount();
  if (level === "distritos" && provinceId) return territoryAmount(buckets.pascoByDistrict, districtTerritoryKey(provinceId, selectedId));
  if (level === "pasco") return territoryAmount(buckets.pascoByProvince, selectedId);
  return territoryAmount(buckets.byDepartment, selectedId);
}

function AmountList({ amount }: { amount: TerritoryAmount }) {
  return (
    <dl className="mt-3 space-y-1.5 text-[13px]">
      <div className="flex justify-between gap-3">
        <dt className="text-[#66736a] dark:text-muted-foreground">Pedidos pagados</dt>
        <dd className="font-bold">{amount.orders}</dd>
      </div>
      <div className="flex justify-between gap-3">
        <dt className="text-[#66736a] dark:text-muted-foreground">Ventas de artículos</dt>
        <dd className="font-bold">{formatPEN(amount.revenue)}</dd>
      </div>
      {amount.pickups > 0 ? (
        <div className="flex justify-between gap-3">
          <dt className="text-[#66736a] dark:text-muted-foreground">Recojo coordinado</dt>
          <dd className="font-bold">{amount.pickups}</dd>
        </div>
      ) : null}
    </dl>
  );
}
