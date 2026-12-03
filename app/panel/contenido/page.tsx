import { AdminPage } from "@/components/admin/AdminPage";
import { ContenidoView } from "@/components/admin/views/ContenidoView";

export default function Page() {
  return (
    <AdminPage path="/contenido">
      <ContenidoView />
    </AdminPage>
  );
}
