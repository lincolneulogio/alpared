import { AdminPage } from "@/components/admin/AdminPage";
import { CatalogCategoriesView } from "@/components/admin/views/CatalogCategoriesView";

export default function Page() {
  return (
    <AdminPage path="/categorias">
      <CatalogCategoriesView />
    </AdminPage>
  );
}
