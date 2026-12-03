import { AdminPage } from "@/components/admin/AdminPage";
import { CuponesView } from "@/components/admin/views/CuponesView";

export default function Page() {
  return (
    <AdminPage path="/cupones">
      <CuponesView />
    </AdminPage>
  );
}
