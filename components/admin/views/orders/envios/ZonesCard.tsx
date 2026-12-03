import { AdminCard } from "@/components/admin";
import { MapaZonas } from "@/components/mapa/MapaZonas";
import type { ShippingZone, ShippingZoneId } from "@/lib/site/types";
import { ZoneCard } from "./ZoneCard";

interface ZonesCardProps {
  zones: ShippingZone[];
  displayZones: ShippingZone[];
  address: string;
  onEditZone: (index: number) => void;
}

export function ZonesCard({ zones, displayZones, address, onEditZone }: ZonesCardProps) {
  const editById = (zoneId: ShippingZoneId) => {
    const index = zones.findIndex((zone) => zone.id === zoneId);
    if (index >= 0) onEditZone(index);
  };

  return (
    <AdminCard title="Zonas de cobertura">
      <p className="mb-4 rounded-lg bg-[#eef7f0] px-3 py-2.5 text-[12.5px] leading-relaxed text-[#1a4d32] dark:bg-[#1b3427] dark:text-[#c9e6d4]">
        El flete está incluido en el precio de cada artículo: el cliente no paga envío. Las zonas solo definen los plazos de entrega por departamento. Un departamento pertenece a una sola zona; si no está asignado, usa el plazo de “Resto del país”.
      </p>
      <MapaZonas zones={displayZones} address={address} onEditZone={editById} />
      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        {zones.map((zone, index) => zone.id === "recojo" ? null : (
          <ZoneCard key={zone.id} zone={zone} onEdit={() => onEditZone(index)} />
        ))}
      </div>
    </AdminCard>
  );
}
