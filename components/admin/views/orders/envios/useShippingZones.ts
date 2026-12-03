"use client";

import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { useAdmin } from "@/components/admin";
import { DEFAULT_SHIPPING_ZONES, type ShippingZone } from "@/lib/site/types";
import { useAdminSite } from "@/lib/site/use-site";
import { claimDepartments } from "./zoneClaims";

interface ZonePreview {
  id: ShippingZone["id"];
  departments: string[];
}

export function useShippingZones() {
  const { log } = useAdmin();
  const { settings, saveShippingZones } = useAdminSite();
  const [zones, setZones] = useState<ShippingZone[]>(DEFAULT_SHIPPING_ZONES);
  const [editingZone, setEditingZone] = useState<number | null>(null);
  const [zonePreview, setZonePreview] = useState<ZonePreview | null>(null);
  const [savingZone, setSavingZone] = useState(false);

  useEffect(() => {
    if (settings?.shippingZones) setZones(settings.shippingZones);
  }, [settings?.shippingZones]);

  const displayZones = useMemo(() => {
    if (!zonePreview) return zones;
    const target = zones.find((zone) => zone.id === zonePreview.id);
    return target ? claimDepartments(zones, { ...target, departments: zonePreview.departments }) : zones;
  }, [zonePreview, zones]);

  const persistZone = async (updatedZone: ShippingZone) => {
    const next = claimDepartments(zones, updatedZone);
    setSavingZone(true);
    try {
      const snapshot = await saveShippingZones(next);
      setZones(snapshot.settings.shippingZones);
      toast.success(`Zona "${updatedZone.name}" actualizada`);
      log(`Actualizó la zona de envío ${updatedZone.name}`, "Envíos");
      setEditingZone(null);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "No se pudieron guardar las tarifas de envío");
    } finally {
      setSavingZone(false);
    }
  };

  const closeEditor = () => {
    setEditingZone(null);
    setZonePreview(null);
  };

  const previewDepartments = (departments: string[]) => {
    const zone = editingZone === null ? undefined : zones[editingZone];
    if (zone) setZonePreview({ id: zone.id, departments });
  };

  return {
    address: settings?.address ?? "",
    zones,
    displayZones,
    editingZone,
    savingZone,
    setEditingZone,
    persistZone,
    closeEditor,
    previewDepartments,
  };
}
