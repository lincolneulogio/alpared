import departments from "@/lib/geo/peru-map/departments.json";
import pascoProvincesJson from "@/lib/geo/peru-map/pasco-provinces.json";
import pascoDistrictsJson from "@/lib/geo/peru-map/pasco-districts.json";

export interface MapPathRegion {
  id: string;
  d: string;
  area: number;
  label: [number, number];
}

export interface MapPathSet {
  viewBox: string;
  width: number;
  height: number;
  regions: MapPathRegion[];
  unmapped?: string[];
}

export const peruDepartments = departments as unknown as MapPathSet;
export const pascoProvinces = pascoProvincesJson as unknown as MapPathSet;
export const pascoDistricts = pascoDistrictsJson as unknown as Record<string, MapPathSet>;
