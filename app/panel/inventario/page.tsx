"use client";

import { AdminShell } from "@/components/admin";
import { InventarioView } from "@/components/admin/views/InventarioView";

export default function Page() {
  return (
    <AdminShell base="/panel" title="Inventario" subtitle="Existencias, movimientos y alertas de stock.">
      <InventarioView base="/panel" />
    </AdminShell>
  );
}
