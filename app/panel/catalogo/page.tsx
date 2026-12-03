import { AdminPage } from "@/components/admin/AdminPage";
import { CatalogProductsView } from "@/components/admin/views/CatalogProductsView";

export default function Page() {
  return (
    <AdminPage path="/catalogo">
      <CatalogProductsView />
    </AdminPage>
  );
}
