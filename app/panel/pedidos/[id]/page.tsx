import { AdminPage } from "@/components/admin/AdminPage";
import { PedidoDetailView } from "@/components/admin/views/PedidoDetailView";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <AdminPage path="/pedidos" title={`Pedido #${id}`} subtitle="Revisa artículos, cliente, pago y envío.">
      <PedidoDetailView orderId={id} />
    </AdminPage>
  );
}
