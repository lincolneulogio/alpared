"use client";

import { AdminShell } from "@/components/admin";
import { CatalogCategoriesView } from "@/components/admin/views/CatalogCategoriesView";

export default function Page() {
  return (
    <AdminShell base="/panel" title="Categorías" subtitle="Organiza el catálogo por líneas: Ovinos y Camélidos.">
      <CatalogCategoriesView />
    </AdminShell>
  );
}
