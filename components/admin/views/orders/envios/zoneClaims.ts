import type { ShippingZone } from "@/lib/site/types";

export function fold(value: string): string {
  return value.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
}

/**
 * Aplica `updated` sobre la lista: la zona editada se reemplaza y sus departamentos
 * se retiran de las demás (salvo "recojo", que no cubre departamentos).
 */
export function claimDepartments(zones: ShippingZone[], updated: ShippingZone): ShippingZone[] {
  const claimed = new Set(updated.departments);
  return zones.map((zone) => {
    if (zone.id === updated.id) return updated;
    if (updated.id === "recojo" || zone.id === "recojo") return zone;
    return { ...zone, departments: zone.departments.filter((department) => !claimed.has(department)) };
  });
}
