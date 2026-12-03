"use client";

import { useEffect, useMemo, useState } from "react";
import { Clock, Download, Mail, MapPin, Phone, ShoppingBag } from "lucide-react";
import { useQueryState, parseAsString } from "nuqs";
import { debounce } from "es-toolkit";
import { formatPEN } from "@/components/cart/CartContext";
import { AdminCard, AdminSearch, AdminSwitch, GhostButton, type AdminBase } from "@/components/admin";
import { downloadExcel } from "@/components/admin/excel";

type ClientOrder = { id: string; number: string; dateLabel: string; total: number };
type Client = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  city: string;
  orders: number;
  total: number;
  since: string;
  isActive: boolean;
  addressCount: number;
  history: ClientOrder[];
};

export function ClientesView({ base }: { base: AdminBase }) {
  void base;
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);

  const [query, setQueryRaw] = useQueryState("q", parseAsString.withDefault(""));
  const setQuery = useMemo(
    () => debounce((value: string) => void setQueryRaw(value || null), 200),
    [setQueryRaw],
  );

  async function load() {
    setLoading(true);
    try {
      const response = await fetch("/api/admin/clients", { cache: "no-store" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "No se pudieron cargar los clientes");
      setClients(result);
      setError("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No se pudieron cargar los clientes");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void load(); }, []);

  async function toggleActive(client: Client) {
    setBusyId(client.id);
    setError("");
    try {
      const response = await fetch("/api/admin/clients", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ id: client.id, isActive: !client.isActive }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "No se pudo actualizar la cuenta");
      setClients((current) => current.map((entry) => entry.id === result.id
        ? { ...entry, isActive: result.isActive }
        : entry));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No se pudo actualizar la cuenta");
    } finally {
      setBusyId(null);
    }
  }

  const q = query.trim().toLowerCase();
  const filteredClients = useMemo(
    () => clients.filter((client) =>
      q ? `${client.name} ${client.email} ${client.phone ?? ""}`.toLowerCase().includes(q) : true,
    ),
    [clients, q],
  );

  return (
    <div className="space-y-4">
      <div className="grid gap-3 rounded-xl bg-white p-4 shadow-[0_1px_8px_rgba(0,0,0,0.08)] dark:bg-card dark:shadow-[0_1px_8px_rgba(0,0,0,0.3)] sm:grid-cols-[1fr_auto]">
        <AdminSearch value={query} onChange={setQuery} placeholder="Buscar por nombre, correo o teléfono..." />
        <GhostButton
          className="px-3 py-2 text-[12px]"
          onClick={() => downloadExcel("clientes", ["Nombre", "Correo", "Teléfono", "Ciudad", "Pedidos", "Total (S/)", "Estado"], filteredClients.map((client) => [client.name, client.email, client.phone ?? "", client.city, client.orders, client.total, client.isActive ? "Activo" : "Inactivo"]))}
        >
          <Download size={13} /> Exportar
        </GhostButton>
      </div>

      {error ? <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p> : null}
      {loading ? <p className="py-8 text-center text-sm text-[#66736a]">Cargando clientes…</p> : null}
      {!loading && clients.length === 0 && !error ? <AdminCard><p className="py-6 text-center text-[13px] text-[#66736a] dark:text-gray-300">Aún no hay clientes registrados.</p></AdminCard> : null}

      {!loading ? <div className="grid gap-4 xl:grid-cols-2">
        {filteredClients.map((client) => {
          const open = openId === client.id;
          return (
            <AdminCard key={client.id}>
              <div className="flex items-start justify-between gap-3">
                <p className="flex items-center gap-3">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#eef3ec] font-heading text-[14px] font-bold text-primary dark:bg-[#267747]/20 dark:text-[#a6d7b2]">
                    {client.name.split(" ").slice(0, 2).map((word) => word[0]).join("")}
                  </span>
                  <span>
                    <span className="block text-[14px] font-bold">{client.name}</span>
                    <span className="flex items-center gap-1 text-[11.5px] text-[#66736a] dark:text-gray-300">
                      <Clock size={11} /> Cliente desde {client.since}
                    </span>
                  </span>
                </p>
                <span className="flex items-center gap-2">
                  <span className={`text-[11px] ${client.isActive ? "text-[#1a7f4b] dark:text-[#83c999]" : "text-zinc-500 dark:text-gray-400"}`}>
                    {client.isActive ? "Activo" : "Inactivo"}
                  </span>
                  <AdminSwitch
                    checked={client.isActive}
                    onChange={() => void toggleActive(client)}
                    disabled={busyId !== null}
                    label={`${client.isActive ? "Desactivar" : "Activar"} cuenta de ${client.name}`}
                  />
                </span>
              </div>

              <ul className="mt-3 space-y-1.5 text-[12.5px] text-[#475467] dark:text-gray-300">
                <li className="flex items-center gap-2"><Mail size={13} className="text-[#929b94] dark:text-gray-400" /> {client.email}</li>
                <li className="flex items-center gap-2"><Phone size={13} className="text-[#929b94] dark:text-gray-400" /> {client.phone || "Sin teléfono registrado"}</li>
                <li className="flex items-center gap-2"><MapPin size={13} className="text-[#929b94] dark:text-gray-400" /> {client.city}</li>
              </ul>

              <div className="mt-3 flex items-center justify-between rounded-lg bg-[#faf8f1] px-3 py-2 text-[12.5px] dark:bg-muted">
                <span className="flex items-center gap-1.5">
                  <ShoppingBag size={13} /> {client.orders} pedidos
                </span>
                <span><strong>Histórico:</strong> {formatPEN(client.total)}</span>
              </div>

              <button
                type="button"
                onClick={() => setOpenId(open ? null : client.id)}
                aria-expanded={open}
                className="mt-3 rounded-md text-[12.5px] font-bold text-primary hover:underline dark:text-[#a6d7b2]"
              >
                {open ? "Ocultar perfil ▲" : "Ver perfil completo ▼"}
              </button>

              {open ? (
                <div className="mt-3 space-y-2 rounded-lg border border-[#eef0ec] p-3 text-[12.5px] dark:border-border">
                  <p><strong>Historial de pedidos:</strong></p>
                  {client.history.length > 0 ? <ul className="space-y-1.5">
                    {client.history.map((order) => (
                      <li key={order.id} className="flex justify-between gap-2">
                        <span>{order.number} · {order.dateLabel}</span>
                        <span>{formatPEN(order.total)}</span>
                      </li>
                    ))}
                  </ul> : <p className="text-[#66736a] dark:text-gray-300">Este cliente aún no tiene pedidos.</p>}
                  <p className="text-[#66736a] dark:text-gray-300">Direcciones registradas: {client.addressCount}.</p>
                  <p className="text-[11.5px] text-[#929b94] dark:text-gray-400">Nunca se muestran contraseñas ni datos de autenticación.</p>
                </div>
              ) : null}
            </AdminCard>
          );
        })}
      </div> : null}
      {!loading && filteredClients.length === 0 && clients.length > 0 ? (
        <AdminCard>
          <p className="py-6 text-center text-[13px] text-[#66736a] dark:text-gray-300">Sin resultados para &ldquo;{query}&rdquo;.</p>
        </AdminCard>
      ) : null}
    </div>
  );
}
