import { shippingZoneForDepartment } from "@/lib/checkout/pricing";
import { listDistricts, listProvinces } from "@/lib/geo/ubigeo";
import { PERU_DEPARTMENTS, type ShippingZone } from "@/lib/site/types";

/** Departamento de la base de AlpaRed. En la app el ubigeo se llama Pasco; la ciudad es Cerro de Pasco. */
export const HOME_DEPARTMENT = "Pasco" as const;

export interface OriginPlace {
  department: string;
  province: string | null;
  district: string | null;
}

export interface TerritoryAmount {
  orders: number;
  revenue: number;
  pickups: number;
}

export interface TerritoryRow {
  department: string;
  province: string;
  district: string;
  revenue: number;
  pickup: boolean;
}

export interface TerritoryBuckets {
  byDepartment: Map<string, TerritoryAmount>;
  pascoByProvince: Map<string, TerritoryAmount>;
  pascoByDistrict: Map<string, TerritoryAmount>;
  national: TerritoryAmount;
  unrecognized: TerritoryAmount;
}

export function pascoDisplayName(address: string): string {
  return foldTerritoryName(address).includes("cerro de pasco") ? "Pasco · Cerro de Pasco" : "Pasco";
}

export function foldTerritoryName(value: string): string {
  return value.trim().normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
}

export function matchDepartmentName(value: string): (typeof PERU_DEPARTMENTS)[number] | null {
  const folded = foldTerritoryName(value);
  return PERU_DEPARTMENTS.find((department) => foldTerritoryName(department) === folded) ?? null;
}

export function matchPascoProvince(value: string): string | null {
  const folded = foldTerritoryName(value);
  return listProvinces(HOME_DEPARTMENT).find((province) => foldTerritoryName(province) === folded) ?? null;
}

function includesTerritoryName(haystack: string, name: string): boolean {
  const foldedName = foldTerritoryName(name);
  if (!foldedName) return false;
  const escaped = foldedName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(?:^|[^a-z0-9])${escaped}(?:[^a-z0-9]|$)`).test(foldTerritoryName(haystack));
}

export function originFromAddress(address: string): OriginPlace {
  const mentioned = PERU_DEPARTMENTS.find((department) => includesTerritoryName(address, department));
  const department = mentioned ?? HOME_DEPARTMENT;
  if (department !== HOME_DEPARTMENT) {
    return { department, province: null, district: null };
  }

  const districts = listProvinces(HOME_DEPARTMENT)
    .flatMap((province) => listDistricts(HOME_DEPARTMENT, province).map((district) => ({ province, district })))
    .sort((left, right) => right.district.length - left.district.length);
  const match = districts.find(({ district }) => includesTerritoryName(address, district));

  return {
    department,
    province: match?.province ?? null,
    district: match?.district ?? null,
  };
}

export function zoneForDepartment(department: string, zones: ShippingZone[]): ShippingZone | null {
  const zoneId = shippingZoneForDepartment(department, zones);
  return zones.find((zone) => zone.id === zoneId) ?? null;
}

export function emptyTerritoryAmount(): TerritoryAmount {
  return { orders: 0, revenue: 0, pickups: 0 };
}

export function territoryAmount(map: Map<string, TerritoryAmount>, key: string): TerritoryAmount {
  return map.get(key) ?? emptyTerritoryAmount();
}

export function districtTerritoryKey(province: string, district: string): string {
  return `${province}\u0000${district}`;
}

function addAmount(bucket: TerritoryAmount, row: TerritoryRow) {
  bucket.orders += 1;
  bucket.revenue += row.revenue;
  if (row.pickup) bucket.pickups += 1;
}

export function bucketTerritory(rows: TerritoryRow[]): TerritoryBuckets {
  const byDepartment = new Map<string, TerritoryAmount>();
  const pascoByProvince = new Map<string, TerritoryAmount>();
  const pascoByDistrict = new Map<string, TerritoryAmount>();
  const national = emptyTerritoryAmount();
  const unrecognized = emptyTerritoryAmount();

  for (const row of rows) {
    addAmount(national, row);
    const department = matchDepartmentName(row.department);
    if (!department) {
      addAmount(unrecognized, row);
      continue;
    }

    const departmentBucket = byDepartment.get(department) ?? emptyTerritoryAmount();
    addAmount(departmentBucket, row);
    byDepartment.set(department, departmentBucket);
    if (department !== HOME_DEPARTMENT) continue;

    const province = matchPascoProvince(row.province);
    if (!province) continue;
    const provinceBucket = pascoByProvince.get(province) ?? emptyTerritoryAmount();
    addAmount(provinceBucket, row);
    pascoByProvince.set(province, provinceBucket);

    const district = listDistricts(HOME_DEPARTMENT, province).find(
      (item) => foldTerritoryName(item) === foldTerritoryName(row.district),
    );
    if (!district) continue;
    const key = districtTerritoryKey(province, district);
    const districtBucket = pascoByDistrict.get(key) ?? emptyTerritoryAmount();
    addAmount(districtBucket, row);
    pascoByDistrict.set(key, districtBucket);
  }

  return { byDepartment, pascoByProvince, pascoByDistrict, national, unrecognized };
}
