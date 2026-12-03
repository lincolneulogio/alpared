"use client";

import { useMemo, useState } from "react";
import { peruDepartments } from "@/lib/geo/peru-paths";
import { jumpToMapPlace, listMapPlaces } from "@/lib/geo/map-places";
import { HOME_DEPARTMENT, originFromAddress, pascoDisplayName, zoneForDepartment } from "@/lib/geo/territory";
import type { ShippingZone, ShippingZoneId } from "@/lib/site/types";
import { zoneFill } from "./colors";
import { MapaPeru, type MapShape } from "./MapaPeru";
import { useDarkMap } from "./use-dark-map";

export function MapaZonas({
  zones,
  address,
  onEditZone,
}: {
  zones: ShippingZone[];
  address: string;
  onEditZone: (zoneId: ShippingZoneId) => void;
}) {
  const dark = useDarkMap();
  const origin = originFromAddress(address);
  const places = useMemo(
    () => listMapPlaces(address).filter((place) => place.level === "nacional"),
    [address],
  );
  const [selectedId, setSelectedId] = useState<string | null>(HOME_DEPARTMENT);
  const shapes = useMemo<MapShape[]>(() => peruDepartments.regions.map((region) => {
    const zone = zoneForDepartment(region.id, zones);
    return {
      id: region.id,
      fill: zone ? zoneFill(zone.id, dark) : (dark ? "#243029" : "#efe8d4"),
      title: region.id === HOME_DEPARTMENT ? pascoDisplayName(address) : region.id,
      tooltip: zone ? `${zone.name} · ${zone.days}` : "Sin zona asignada",
    };
  }), [address, dark, zones]);
  const zone = selectedId ? zoneForDepartment(selectedId, zones) : null;

  return (
    <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_240px]">
      <MapaPeru
        level="nacional"
        atlas={peruDepartments}
        shapes={shapes}
        places={places}
        selectedId={selectedId}
        emphasisId={origin.department}
        showCallao
        lockLevel
        onSelect={setSelectedId}
        onDrill={setSelectedId}
        onLevelChange={() => setSelectedId(HOME_DEPARTMENT)}
        onJump={(place) => setSelectedId(jumpToMapPlace(place).selectedId)}
      />
      <aside className="rounded-xl bg-[#faf8f1] p-4 dark:border dark:border-[#304036] dark:bg-[#222e26]">
        <p className="text-[11px] font-bold tracking-[0.12em] text-accent uppercase">Departamento</p>
        <h3 className="mt-1 font-heading text-[18px] font-bold">
          {selectedId === HOME_DEPARTMENT ? pascoDisplayName(address) : selectedId ?? "Selecciona"}
        </h3>
        {zone ? (
          <>
            <p className="mt-2 text-[13px] text-[#66736a] dark:text-muted-foreground">
              {zone.name} · {zone.days}
            </p>
            {zone.id !== "recojo" ? (
              <button
                type="button"
                onClick={() => onEditZone(zone.id)}
                className="mt-4 w-full rounded-lg bg-primary px-3 py-2 text-[12.5px] font-bold text-white"
              >
                Editar {zone.name}
              </button>
            ) : null}
          </>
        ) : (
          <p className="mt-2 text-[13px] text-[#66736a] dark:text-muted-foreground">Este departamento usa la tarifa de respaldo del checkout.</p>
        )}
        <p className="mt-3 text-[12px] text-[#66736a] dark:text-muted-foreground">
          El color sigue la asignación actual. Si estás editando una zona, el mapa muestra el borrador antes de guardar.
        </p>
      </aside>
    </div>
  );
}
