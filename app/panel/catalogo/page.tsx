"use client";

import { AdminShell } from "@/components/admin";
import { CatalogProductsView } from "@/components/admin/views/CatalogProductsView";

export default function Page() {
  return (
    <AdminShell base="/panel" title="Catálogo" subtitle="Ejemplares y productos: registro, edición, publicación y archivo.">
      <CatalogProductsView base="/panel" />
    </AdminShell>
  );
}
