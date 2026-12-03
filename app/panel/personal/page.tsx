"use client";

import { AdminShell } from "@/components/admin";
import { PersonalView } from "@/components/admin/views/PersonalView";

export default function Page() {
  return (
    <AdminShell base="/panel" title="Personal y usuarios" subtitle="Registro, roles, accesos y actividad del equipo.">
      <PersonalView base="/panel" />
    </AdminShell>
  );
}
