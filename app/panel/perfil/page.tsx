import { AdminPage } from "@/components/admin/AdminPage";
import { AdminProfileView } from "@/components/admin/views/AdminProfileView";

export default function ProfilePage() {
  return <AdminPage path="/perfil"><AdminProfileView /></AdminPage>;
}
