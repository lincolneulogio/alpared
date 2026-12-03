import { AdminShell } from "@/components/admin";
import { CatalogProductDetailView } from "@/components/admin/views/CatalogProductDetailView";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <AdminShell base="/panel" title="Detalle del artículo" subtitle={`Código: ${id.toUpperCase()}`}>
      <CatalogProductDetailView key={id} base="/panel" productId={id} />
    </AdminShell>
  );
}
