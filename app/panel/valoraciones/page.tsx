"use client";

import { AdminShell } from "@/components/admin";
import { ValoracionesView } from "@/components/admin/views/ValoracionesView";

export default function Page() {
  return (
    <AdminShell base="/panel" title="Valoraciones" subtitle="Modera y responde las opiniones de compradores verificados.">
      <ValoracionesView base="/panel" />
    </AdminShell>
  );
}
