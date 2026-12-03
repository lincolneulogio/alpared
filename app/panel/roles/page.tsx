"use client";

import { AdminShell } from "@/components/admin";
import { RolesView } from "@/components/admin/views/RolesView";

export default function Page() {
  return (
    <AdminShell base="/panel" title="Roles y permisos" subtitle="Matriz de accesos de los tres roles.">
      <RolesView base="/panel" />
    </AdminShell>
  );
}
