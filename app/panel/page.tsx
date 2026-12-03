"use client";

import { AdminShell } from "@/components/admin";
import { DashboardView } from "@/components/admin/views/DashboardView";

export default function SuperadminPage() {
  return (
    <AdminShell base="/panel" title="Panel de control" subtitle="Estado general de la operación y del negocio.">
      <DashboardView base="/panel" />
    </AdminShell>
  );
}
