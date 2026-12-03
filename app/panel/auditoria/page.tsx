"use client";

import { AdminShell } from "@/components/admin";
import { AuditoriaView } from "@/components/admin/views/AuditoriaView";

export default function Page() {
  return (
    <AdminShell base="/panel" title="Auditoría" subtitle="Quién hizo qué, cuándo y en qué módulo.">
      <AuditoriaView base="/panel" />
    </AdminShell>
  );
}
