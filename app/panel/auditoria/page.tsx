import { AdminPage } from "@/components/admin/AdminPage";
import { AuditoriaView } from "@/components/admin/views/AuditoriaView";

export default function Page() {
  return (
    <AdminPage path="/auditoria">
      <AuditoriaView />
    </AdminPage>
  );
}
