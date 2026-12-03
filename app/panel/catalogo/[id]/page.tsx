import { AdminPage } from "@/components/admin/AdminPage";
import { CatalogProductDetailView } from "@/components/admin/views/CatalogProductDetailView";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <AdminPage path="/catalogo" title="Detalle del artículo" subtitle={`Código: ${id.toUpperCase()}`}>
      <CatalogProductDetailView key={id} productId={id} />
    </AdminPage>
  );
}
