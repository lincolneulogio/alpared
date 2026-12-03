"use client";

import { AdminShell } from "@/components/admin";
import { BannersView } from "@/components/admin/views/BannersView";

export default function Page() {
  return (
    <AdminShell base="/panel" title="Banners e imágenes" subtitle="Portadas y promocionales del sitio.">
      <BannersView base="/panel" />
    </AdminShell>
  );
}
