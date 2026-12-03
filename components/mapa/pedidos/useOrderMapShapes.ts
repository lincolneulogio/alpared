"use client";

import { useMemo } from "react";

import { formatPEN } from "@/lib/currency";
import { pascoDistricts, pascoProvinces, peruDepartments } from "@/lib/geo/peru-paths";
import type { MapLevel } from "@/lib/geo/map-places";
import {
  HOME_DEPARTMENT,
  districtTerritoryKey,
  emptyTerritoryAmount,
  pascoDisplayName,
  territoryAmount,
  zoneForDepartment,
  type bucketTerritory,
  type TerritoryAmount,
} from "@/lib/geo/territory";
import { PERU_DEPARTMENTS } from "@/lib/site/types";
import { revenueFill, zoneFill } from "../colors";
import type { MapShape } from "../MapaPeru";

export type ColorMode = "pedidos" | "zonas";
export type TerritoryBuckets = ReturnType<typeof bucketTerritory>;
type Zones = Parameters<typeof zoneForDepartment>[1];

function zoneTooltip(department: string, zones: Zones): string {
  const zone = zoneForDepartment(department, zones);
  return zone ? `${zone.name} · ${formatPEN(zone.cost)} · ${zone.days}` : "Zona de envío no disponible";
}

function tooltipForAmount(amount: TerritoryAmount): string {
  if (amount.orders === 0) return "Sin pedidos pagados";
  return `${amount.orders} pedidos · ${formatPEN(amount.revenue)}`;
}

export function selectedAmountOf(
  level: MapLevel,
  selectedId: string | null,
  provinceId: string | null,
  buckets: TerritoryBuckets,
): TerritoryAmount {
  if (!selectedId) return emptyTerritoryAmount();
  if (level === "distritos" && provinceId) return territoryAmount(buckets.pascoByDistrict, districtTerritoryKey(provinceId, selectedId));
  if (level === "pasco") return territoryAmount(buckets.pascoByProvince, selectedId);
  return territoryAmount(buckets.byDepartment, selectedId);
}

const maxOf = (values: number[]): number => Math.max(0, ...values);

interface ShapeInput {
  level: MapLevel;
  provinceId: string | null;
  colorMode: ColorMode;
  buckets: TerritoryBuckets;
  zones: Zones;
  dark: boolean;
  address: string;
}

/** Formas coloreadas del nivel actual del mapa (por ventas o por zona de envío). */
export function useOrderMapShapes({ level, provinceId, colorMode, buckets, zones, dark, address }: ShapeInput) {
  const districtAtlas = provinceId ? pascoDistricts[provinceId] : undefined;
  const maxRevenue = maxOf(PERU_DEPARTMENTS.map((department) => territoryAmount(buckets.byDepartment, department).revenue));

  const shapes = useMemo<MapShape[]>(() => {
    // Cada nivel define sus regiones, cómo leer su monto y a qué departamento pertenece.
    const levelConfig = level === "distritos" && provinceId && districtAtlas
      ? {
          regions: districtAtlas.regions,
          amountOf: (id: string) => territoryAmount(buckets.pascoByDistrict, districtTerritoryKey(provinceId, id)),
          departmentOf: () => HOME_DEPARTMENT,
          titleOf: (id: string) => id,
        }
      : level === "pasco"
        ? {
            regions: pascoProvinces.regions,
            amountOf: (id: string) => territoryAmount(buckets.pascoByProvince, id),
            departmentOf: () => HOME_DEPARTMENT,
            titleOf: (id: string) => id,
          }
        : {
            regions: peruDepartments.regions,
            amountOf: (id: string) => territoryAmount(buckets.byDepartment, id),
            departmentOf: (id: string) => id,
            titleOf: (id: string) => (id === HOME_DEPARTMENT ? pascoDisplayName(address) : id),
            // El nivel nacional escala sobre todos los departamentos del ubigeo, no solo los dibujados.
            max: maxRevenue,
          };
    const { regions, amountOf, departmentOf, titleOf } = levelConfig;
    const levelMax = levelConfig.max ?? maxOf(regions.map((region) => amountOf(region.id).revenue));
    return regions.map((region) => {
      const amount = amountOf(region.id);
      const department = departmentOf(region.id);
      const zone = zoneForDepartment(department, zones);
      return {
        id: region.id,
        fill: colorMode === "zonas"
          ? (zone ? zoneFill(zone.id, dark) : (dark ? "#243029" : "#efe8d4"))
          : revenueFill(amount.revenue, levelMax, dark),
        title: titleOf(region.id),
        tooltip: colorMode === "zonas" ? zoneTooltip(department, zones) : tooltipForAmount(amount),
      };
    });
  }, [address, buckets, colorMode, dark, districtAtlas, level, maxRevenue, provinceId, zones]);

  return { shapes, maxRevenue, districtAtlas };
}
