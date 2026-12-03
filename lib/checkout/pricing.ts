import type { ShippingZone, ShippingZoneId } from "@/lib/site/types";

// El flete está incluido en el precio de cada artículo: el checkout no cobra
// envío. Las zonas solo se usan para mostrar cobertura y plazos.

function normalizeDepartment(department: string): string {
  return department.trim().normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

export function shippingZoneForDepartment(department: string, zones: ShippingZone[]): ShippingZoneId {
  const normalized = normalizeDepartment(department);
  return zones.find((zone) =>
    zone.id !== "recojo" && zone.departments.some((value) => normalizeDepartment(value) === normalized),
  )?.id ?? "resto";
}
