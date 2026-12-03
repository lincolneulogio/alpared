import { AdminPage } from "@/components/admin/AdminPage";
import { RolesView } from "@/components/admin/views/RolesView";

export default function Page() {
  return (
    <AdminPage path="/roles">
      <RolesView />
    </AdminPage>
  );
}
