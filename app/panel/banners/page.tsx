import { AdminPage } from "@/components/admin/AdminPage";
import { BannersView } from "@/components/admin/views/BannersView";

export default function Page() {
  return (
    <AdminPage path="/banners">
      <BannersView />
    </AdminPage>
  );
}
