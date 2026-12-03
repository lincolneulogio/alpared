import { AdminShell } from "@/components/admin";

import { PedidoDetailView } from "@/components/admin/views/PedidoDetailView";


export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <AdminShell base="/panel" title={`Pedido #${id}`} subtitle="Revisa artículos, cliente, pago y envío.">
      <PedidoDetailView base="/panel" orderId={id} />
    </AdminShell>
  );
}
