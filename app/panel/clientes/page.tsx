"use client";

import { AdminShell } from "@/components/admin";
import { ClientesView } from "@/components/admin/views/ClientesView";

export default function Page() {
  return (
    <AdminShell base="/panel" title="Clientes" subtitle="Perfiles, historial e incidencias de compra.">
      <ClientesView base="/panel" />
    </AdminShell>
  );
}
