"use client";

import { AdminShell } from "@/components/admin";
import { LeadsView } from "@/components/admin/views/LeadsView";

export default function Page() {
  return (
    <AdminShell base="/panel" title="Consultas y newsletter" subtitle="Responde mensajes, administra suscriptores y prepara campañas.">
      <LeadsView />
    </AdminShell>
  );
}
