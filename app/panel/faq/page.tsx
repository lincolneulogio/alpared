"use client";

import { AdminShell } from "@/components/admin";
import { FaqView } from "@/components/admin/views/FaqView";

export default function Page() {
  return (
    <AdminShell base="/panel" title="Preguntas frecuentes" subtitle="FAQ y textos legales visibles en la web.">
      <FaqView base="/panel" />
    </AdminShell>
  );
}
