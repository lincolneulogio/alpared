import { listDistricts, listProvinces } from "@/lib/geo/ubigeo";
import { peruDepartments } from "@/lib/geo/peru-paths";
import { HOME_DEPARTMENT, foldTerritoryName, pascoDisplayName, type OriginPlace } from "@/lib/geo/territory";

export type MapLevel = "nacional" | "pasco" | "distritos";

export interface MapPlace {
  id: string;
  title: string;
  level: MapLevel;
  province: string | null;
  hint: string;
}

export interface MapNavigation {
  level: MapLevel;
  provinceId: string | null;
  selectedId: string | null;
}

export function listMapPlaces(address = ""): MapPlace[] {
  const pascoTitle = pascoDisplayName(address);
  const departments = peruDepartments.regions.map((region) => ({
    id: region.id,
    title: region.id === HOME_DEPARTMENT ? pascoTitle : region.id,
    level: "nacional" as const,
    province: null,
    hint: "Departamento",
  }));
  const provinces = listProvinces(HOME_DEPARTMENT).map((province) => ({
    id: province,
    title: province,
    level: "pasco" as const,
    province: null,
    hint: "Provincia de Pasco",
  }));
  const districts = listProvinces(HOME_DEPARTMENT).flatMap((province) =>
    listDistricts(HOME_DEPARTMENT, province).map((district) => ({
      id: district,
      title: district,
      level: "distritos" as const,
      province,
      hint: `Distrito de ${province}`,
    })),
  );
  return [...departments, ...provinces, ...districts];
}

export function filterMapPlaces(places: MapPlace[], query: string): MapPlace[] {
  const folded = foldTerritoryName(query);
  if (folded.length < 2) return [];
  return places
    .filter((place) => foldTerritoryName(`${place.title} ${place.hint}`).includes(folded))
    .slice(0, 8);
}

export function activateMapSelection(current: MapNavigation, id: string, origin: OriginPlace): MapNavigation {
  if (current.level === "nacional" && id === HOME_DEPARTMENT) {
    return { level: "pasco", provinceId: null, selectedId: origin.province };
  }
  if (current.level === "pasco") {
    return {
      level: "distritos",
      provinceId: id,
      selectedId: origin.province === id ? origin.district : null,
    };
  }
  return { ...current, selectedId: id };
}

export function jumpToMapPlace(place: MapPlace): MapNavigation {
  if (place.level === "distritos") {
    return { level: "distritos", provinceId: place.province, selectedId: place.id };
  }
  if (place.level === "pasco") {
    return { level: "pasco", provinceId: null, selectedId: place.id };
  }
  return { level: "nacional", provinceId: null, selectedId: place.id };
}

export function openMapLevel(level: "nacional" | "pasco", origin: OriginPlace): MapNavigation {
  if (level === "pasco") {
    return { level: "pasco", provinceId: null, selectedId: origin.province ?? HOME_DEPARTMENT };
  }
  return { level: "nacional", provinceId: null, selectedId: HOME_DEPARTMENT };
}

export function checkoutTerritoryHref(input: {
  department: string;
  province?: string | null;
  district?: string | null;
}): string {
  const params = new URLSearchParams({ departamento: input.department });
  if (input.province) params.set("provincia", input.province);
  if (input.district) params.set("distrito", input.district);
  return `/checkout?${params.toString()}`;
}

export function pedidosTerritoryHref(
  base: string,
  input: { department?: string | null; province?: string | null; district?: string | null },
): string {
  const params = new URLSearchParams();
  if (input.department) params.set("departamento", input.department);
  if (input.province) params.set("provincia", input.province);
  if (input.district) params.set("distrito", input.district);
  const query = params.toString();
  return query ? `${base}/pedidos?${query}` : `${base}/pedidos`;
}
