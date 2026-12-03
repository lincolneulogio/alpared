"use client";

import { AdminShell } from "@/components/admin";
import { EnviosView } from "@/components/admin/views/EnviosView";

export default function Page() {
  return (
    <AdminShell base="/panel" title="Envíos y entregas" subtitle="Zonas, transportistas y seguimiento por pedido.">
      <EnviosView base="/panel" />
    </AdminShell>
  );
}
