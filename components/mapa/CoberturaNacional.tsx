"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { MapPin } from "lucide-react";
import { listDistricts } from "@/lib/geo/ubigeo";
import { pascoDistricts, pascoProvinces, peruDepartments } from "@/lib/geo/peru-paths";
import {
  activateMapSelection,
  checkoutTerritoryHref,
  jumpToMapPlace,
  listMapPlaces,
  openMapLevel,
  type MapLevel,
} from "@/lib/geo/map-places";
import {
  HOME_DEPARTMENT,
  originFromAddress,
  pascoDisplayName,
  zoneForDepartment,
} from "@/lib/geo/territory";
import { useSiteSnapshot } from "@/lib/site/use-site";
import type { ShippingZone, ShippingZoneId } from "@/lib/site/types";
import { zoneFill } from "./colors";
import { MapaPeru, type MapShape } from "./MapaPeru";
import { useDarkMap } from "./use-dark-map";

const LEGEND_ORDER: ShippingZoneId[] = ["centro", "lima-callao", "resto"];

export function CoberturaNacional() {
  const { settings } = useSiteSnapshot();
  const dark = useDarkMap();
  const origin = originFromAddress(settings.address);
  const places = useMemo(() => listMapPlaces(settings.address), [settings.address]);
  const [level, setLevel] = useState<MapLevel>("nacional");
  const [provinceId, setProvinceId] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(HOME_DEPARTMENT);
  const zones = settings.shippingZones;
  const navigation = { level, provinceId, selectedId };

  const atlas = level === "nacional"
    ? peruDepartments
    : level === "pasco"
      ? pascoProvinces
      : pascoDistricts[provinceId ?? ""] ?? pascoProvinces;

  const shapes = useMemo<MapShape[]>(() => {
    if (level === "distritos" && provinceId) {
      const zone = zoneForDepartment(HOME_DEPARTMENT, zones);
      const districts = pascoDistricts[provinceId];
      return (districts?.regions ?? []).map((region) => ({
        id: region.id,
        fill: zoneFill(zone?.id ?? "resto", dark),
        title: region.id,
        tooltip: zone ? `${zone.name} · flete incluido · ${zone.days}` : "Sin zona de envío",
      }));
    }
    if (level === "pasco") {
      const zone = zoneForDepartment(HOME_DEPARTMENT, zones);
      return pascoProvinces.regions.map((region) => ({
        id: region.id,
        fill: zoneFill(zone?.id ?? "resto", dark),
        title: region.id,
        tooltip: `${listDistricts(HOME_DEPARTMENT, region.id).length} distritos · toca de nuevo para verlos`,
      }));
    }
    return peruDepartments.regions.map((region) => {
      const zone = zoneForDepartment(region.id, zones);
      return {
        id: region.id,
        fill: zoneFill(zone?.id ?? "resto", dark),
        title: region.id === HOME_DEPARTMENT ? pascoDisplayName(settings.address) : region.id,
        tooltip: zone ? `${zone.name} · flete incluido · ${zone.days}` : "Sin zona de envío",
      };
    });
  }, [dark, level, provinceId, settings.address, zones]);

  const legend = LEGEND_ORDER.flatMap((id) => {
    const zone = zones.find((item) => item.id === id);
    if (!zone) return [];
    return [{ id, name: zone.name, fill: zoneFill(id, dark) }];
  });

  const apply = (next: { level: MapLevel; provinceId: string | null; selectedId: string | null }) => {
    setLevel(next.level);
    setProvinceId(next.provinceId);
    setSelectedId(next.selectedId);
  };

  return (
    <section className="bg-white py-14 dark:bg-[#101814]" aria-label="Cobertura de envíos">
      <div className="mx-auto grid w-full max-w-7xl items-start gap-8 px-4 sm:px-6 lg:grid-cols-[minmax(0,1.15fr)_340px]">
        <div>
          <p className="flex items-center gap-2 text-[11px] font-bold tracking-[0.14em] text-accent uppercase">
            <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-accent" />
            Cobertura
          </p>
          <h2 className="mt-2 font-heading text-[28px] leading-tight font-bold text-primary dark:text-[#d7efe0]">
            Desde {origin.department === HOME_DEPARTMENT ? pascoDisplayName(settings.address).replace("Pasco · ", "") : origin.department} a todo el Perú
          </h2>
          <p className="mt-3 max-w-xl text-[13px] leading-relaxed text-[#475467] dark:text-muted-foreground">
            El color es la zona de envío de la tienda. En el celular, un toque en Pasco abre sus provincias y otro abre los distritos. En escritorio, el segundo clic hace lo mismo.
          </p>
          <MapaPeru
            className="mt-6"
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
          <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-[12px] text-[#475467] dark:text-muted-foreground">
            {legend.map((item) => (
              <li key={item.id} className="flex items-center gap-2">
                <span aria-hidden className="h-3 w-3 rounded-sm border border-black/10" style={{ background: item.fill }} />
                {item.name}
              </li>
            ))}
            <li className="flex items-center gap-2">
              <span aria-hidden className="h-3 w-3 rounded-sm border-2 border-[#eba61a]" />
              Nuestra base
            </li>
          </ul>
        </div>
        <TerritoryCard
          level={level}
          selectedId={selectedId}
          provinceId={provinceId}
          zones={zones}
          address={settings.address}
          pickupNote={settings.freePickupNote}
          originProvince={origin.province}
          originDistrict={origin.district}
          unmapped={level === "distritos" && provinceId ? pascoDistricts[provinceId]?.unmapped ?? [] : []}
          onOpenPasco={() => apply(openMapLevel("pasco", origin))}
          onOpenDistricts={(province) => apply(activateMapSelection({ level: "pasco", provinceId: null, selectedId: province }, province, origin))}
          onSelectDistrict={setSelectedId}
        />
      </div>
    </section>
  );
}

function TerritoryCard({
  level,
  selectedId,
  provinceId,
  zones,
  address,
  pickupNote,
  originProvince,
  originDistrict,
  unmapped,
  onOpenPasco,
  onOpenDistricts,
  onSelectDistrict,
}: {
  level: MapLevel;
  selectedId: string | null;
  provinceId: string | null;
  zones: ShippingZone[];
  address: string;
  pickupNote: string;
  originProvince: string | null;
  originDistrict: string | null;
  unmapped: string[];
  onOpenPasco: () => void;
  onOpenDistricts: (province: string) => void;
  onSelectDistrict: (district: string) => void;
}) {
  const department = level === "nacional" ? selectedId : HOME_DEPARTMENT;
  const zone = department ? zoneForDepartment(department, zones) : null;
  const province = level === "pasco" ? selectedId : provinceId;
  const district = level === "distritos" ? selectedId : null;
  const districts = province ? listDistricts(HOME_DEPARTMENT, province) : [];
  const title = level === "distritos"
    ? (district ?? province ?? "Distrito")
    : level === "pasco"
      ? (province ?? "Pasco")
      : (selectedId === HOME_DEPARTMENT ? pascoDisplayName(address) : selectedId ?? "Perú");
  const href = department
    ? checkoutTerritoryHref({
        department,
        province: level === "nacional" ? null : province,
        district,
      })
    : null;

  return (
    <aside className="rounded-xl border border-[#e7e2d4] bg-[#faf8f1] p-5 dark:border-[#304036] dark:bg-[#17211a]">
      <p className="text-[11px] font-bold tracking-[0.14em] text-accent uppercase">
        {level === "distritos" ? "Distrito" : level === "pasco" ? "Provincia de Pasco" : "Departamento"}
      </p>
      <h3 className="mt-1 font-heading text-[22px] font-bold text-[#17251c] dark:text-white">{title}</h3>
      {level === "nacional" && !selectedId ? (
        <p className="mt-3 text-[13px] text-[#66736a] dark:text-muted-foreground">Elige un departamento en el mapa.</p>
      ) : null}
      {department === HOME_DEPARTMENT ? (
        <p className="mt-3 flex items-start gap-2 text-[13px] leading-relaxed text-[#475467] dark:text-muted-foreground">
          <MapPin size={15} className="mt-0.5 shrink-0 text-accent" />
          {address}
        </p>
      ) : null}
      {zone ? (
        <dl className="mt-4 space-y-2 text-[13px]">
          <div className="flex justify-between gap-3">
            <dt className="text-[#66736a] dark:text-muted-foreground">Zona</dt>
            <dd className="font-bold">{zone.name}</dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-[#66736a] dark:text-muted-foreground">Flete</dt>
            <dd className="font-bold">Incluido en el precio</dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-[#66736a] dark:text-muted-foreground">Plazo</dt>
            <dd className="text-right font-semibold">{zone.days}</dd>
          </div>
        </dl>
      ) : null}
      {department === HOME_DEPARTMENT && pickupNote ? (
        <p className="mt-2 text-[12.5px] text-[#66736a] dark:text-muted-foreground">{pickupNote}</p>
      ) : null}
      {href ? (
        <Link href={href} className="mt-4 flex w-full items-center justify-center rounded-lg bg-primary px-4 py-2.5 text-[13px] font-bold text-white hover:bg-primary-hover">
          Enviar a {title}
        </Link>
      ) : null}
      {level === "nacional" && selectedId === HOME_DEPARTMENT ? (
        <button type="button" onClick={onOpenPasco} className="mt-2 w-full rounded-lg border border-primary px-4 py-2.5 text-[13px] font-bold text-primary dark:text-[#78c895]">
          Ver provincias de Pasco
        </button>
      ) : null}
      {level === "pasco" && province ? (
        <button type="button" onClick={() => onOpenDistricts(province)} className="mt-2 w-full rounded-lg border border-primary px-4 py-2.5 text-[13px] font-bold text-primary dark:text-[#78c895]">
          Ver distritos de {province}
        </button>
      ) : null}
      {province && level !== "nacional" ? (
        <div className="mt-4">
          <p className="text-[12px] font-bold text-[#17251c] dark:text-white">Distritos del ubigeo</p>
          <ul className="mt-2 max-h-56 space-y-1 overflow-y-auto text-[12.5px]">
            {districts.map((item) => {
              const isOrigin = province === originProvince && item === originDistrict;
              const missingShape = unmapped.includes(item);
              return (
                <li key={item} className="odd:bg-white dark:odd:bg-[#1d2922]">
                  <button
                    type="button"
                    onClick={() => level === "distritos" ? onSelectDistrict(item) : onOpenDistricts(province)}
                    className="flex w-full items-center justify-between gap-2 rounded-md px-2 py-1 text-left"
                  >
                    <span>
                      {item}
                      {isOrigin ? <span className="ml-1 font-bold text-primary dark:text-[#78c895]">Base</span> : null}
                    </span>
                    {missingShape ? <span className="text-[11px] text-[#66736a]">Sin contorno</span> : null}
                  </button>
                </li>
              );
            })}
          </ul>
          <p className="mt-3 text-[12px] text-[#66736a] dark:text-muted-foreground">
            La tarifa no cambia dentro de Pasco: provincia y distrito usan la zona del departamento.
          </p>
        </div>
      ) : null}
    </aside>
  );
}
