import tree from "@/lib/geo/ubigeo.json";

export type UbigeoTree = Record<string, Record<string, string[]>>;

const ubigeo = tree as UbigeoTree;

export function listDepartments(): string[] {
  return Object.keys(ubigeo);
}

export function listProvinces(department: string): string[] {
  return Object.keys(ubigeo[department] ?? {});
}

export function listDistricts(department: string, province: string): string[] {
  return ubigeo[department]?.[province] ?? [];
}

export function isValidUbigeo(department: string, province: string, district: string): boolean {
  return listDistricts(department, province).includes(district);
}
