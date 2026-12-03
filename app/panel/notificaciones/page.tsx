import { AdminPage } from "@/components/admin/AdminPage";
import { NotificacionesAdminView } from "@/components/admin/views/NotificacionesView";

export default function Page() {
  return (
    <AdminPage path="/notificaciones">
      <NotificacionesAdminView />
    </AdminPage>
  );
}
