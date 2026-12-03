import { AdminPage } from "@/components/admin/AdminPage";
import { EnviosView } from "@/components/admin/views/EnviosView";

export default function Page() {
  return (
    <AdminPage path="/envios">
      <EnviosView />
    </AdminPage>
  );
}
