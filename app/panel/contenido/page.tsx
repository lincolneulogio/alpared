"use client";

import { AdminShell } from "@/components/admin";
import { ContenidoView } from "@/components/admin/views/ContenidoView";

export default function Page() {
  return (
    <AdminShell base="/panel" title="Contenido web" subtitle="Actualiza la información pública sin tocar código.">
      <ContenidoView base="/panel" />
    </AdminShell>
  );
}
