"use client";

import { AdminShell } from "@/components/admin";
import { EstadisticasView } from "@/components/admin/views/EstadisticasView";

export default function Page() {
  return (
    <AdminShell base="/panel" title="Estadísticas" subtitle="Ventas, categorías, artículos y métodos de pago.">
      <EstadisticasView base="/panel" />
    </AdminShell>
  );
}
