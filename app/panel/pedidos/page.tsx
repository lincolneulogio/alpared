"use client";

import { AdminShell } from "@/components/admin";
import { PedidosView } from "@/components/admin/views/PedidosView";

export default function Page() {
  return (
    <AdminShell base="/panel" title="Pedidos" subtitle="Consulta, filtra y actualiza el estado de cada pedido.">
      <PedidosView base="/panel" />
    </AdminShell>
  );
}
