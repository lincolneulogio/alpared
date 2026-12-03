"use client";

import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";

import { AdminShell, AdminCard, adminInput, GhostButton, PrimaryButton, type AdminBase } from "@/components/admin";
import { centsFromSoles, formatPEN, formatPENCents } from "@/lib/currency";
import { api, readApiError } from "@/lib/http";

interface Coupon {
  id: string;
  code: string;
  kind: string;
  value: number;
  minSubtotalCents: number;
  maxUses: number | null;
  usedCount: number;
  active: boolean;
  expiresAt: string | null;
}

function parseSoles(value: string): number | null {
  const normalized = value.trim().replace(",", ".");
  if (!normalized) return 0;
  const amount = Number(normalized);
  if (!Number.isFinite(amount) || amount < 0) return null;
  return amount;
}

function formatExpiry(expiresAt: string | null): string {
  if (!expiresAt) return "sin vencimiento";
  const date = new Date(expiresAt);
  if (Number.isNaN(date.getTime())) return "sin vencimiento";
  return `vence ${new Intl.DateTimeFormat("es-PE", { day: "numeric", month: "short", year: "numeric", timeZone: "America/Lima" }).format(date)}`;
}

export function CuponesView({ base }: { base: AdminBase }) {
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [code, setCode] = useState("");
  const [kind, setKind] = useState<"percent" | "fixed">("percent");
  const [value, setValue] = useState("10");
  const [minSubtotal, setMinSubtotal] = useState("");
  const [maxUses, setMaxUses] = useState("");
  const [expiresOn, setExpiresOn] = useState("");
  const [saving, setSaving] = useState(false);

  const load = async () => {
    const rows = await api.get("admin/coupons").json<Coupon[]>();
    setCoupons(rows);
  };

  useEffect(() => {
    void load().catch(() => toast.error("No se pudieron cargar los cupones"));
  }, []);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const rawValue = parseSoles(value);
    const minimum = parseSoles(minSubtotal);
    if (rawValue === null || rawValue <= 0 || minimum === null) {
      toast.error("Revisa el descuento y el mínimo de compra.");
      return;
    }
    if (kind === "percent" && (!Number.isInteger(rawValue) || rawValue > 100)) {
      toast.error("El porcentaje debe ser un entero entre 1 y 100.");
      return;
    }
    const uses = maxUses.trim() === "" ? null : Number(maxUses);
    if (uses !== null && (!Number.isInteger(uses) || uses < 1)) {
      toast.error("El tope de usos debe ser un entero mayor que cero.");
      return;
    }

    setSaving(true);
    try {
      await api.post("admin/coupons", {
        json: {
          code,
          kind,
          value: kind === "percent" ? rawValue : centsFromSoles(rawValue),
          minSubtotalCents: centsFromSoles(minimum),
          maxUses: uses,
          expiresOn: expiresOn || null,
        },
      });
      setCode("");
      setValue(kind === "percent" ? "10" : "");
      setMinSubtotal("");
      setMaxUses("");
      setExpiresOn("");
      toast.success("Cupón creado");
      await load();
    } catch (error) {
      toast.error(await readApiError(error, "No se pudo crear el cupón"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminShell base={base} title="Cupones" subtitle="Descuentos validados en el servidor al crear el pedido.">
      <AdminCard title="Nuevo cupón">
        <form className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3" onSubmit={(event) => void submit(event)}>
          <label className="block text-[12.5px] font-bold">
            Código
            <input required value={code} onChange={(event) => setCode(event.target.value.toUpperCase())} placeholder="ANDES10" className={`${adminInput} mt-1.5 font-normal`} />
          </label>
          <label className="block text-[12.5px] font-bold">
            Tipo
            <select value={kind} onChange={(event) => setKind(event.target.value === "fixed" ? "fixed" : "percent")} className={`${adminInput} mt-1.5 font-normal`}>
              <option value="percent">Porcentaje</option>
              <option value="fixed">Monto en soles</option>
            </select>
          </label>
          <label className="block text-[12.5px] font-bold">
            {kind === "percent" ? "Descuento (%)" : "Descuento (S/)"}
            <input required inputMode="decimal" value={value} onChange={(event) => setValue(event.target.value)} placeholder={kind === "percent" ? "10" : "10.00"} className={`${adminInput} mt-1.5 font-normal`} />
          </label>
          <label className="block text-[12.5px] font-bold">
            Mínimo de compra (S/)
            <input inputMode="decimal" value={minSubtotal} onChange={(event) => setMinSubtotal(event.target.value)} placeholder="Sin mínimo" className={`${adminInput} mt-1.5 font-normal`} />
          </label>
          <label className="block text-[12.5px] font-bold">
            Tope de usos
            <input inputMode="numeric" value={maxUses} onChange={(event) => setMaxUses(event.target.value)} placeholder="Sin tope" className={`${adminInput} mt-1.5 font-normal`} />
          </label>
          <label className="block text-[12.5px] font-bold">
            Vence
            <input type="date" value={expiresOn} onChange={(event) => setExpiresOn(event.target.value)} className={`${adminInput} mt-1.5 font-normal`} />
          </label>
          <div className="sm:col-span-2 xl:col-span-3">
            <PrimaryButton type="submit" disabled={saving}>{saving ? "Guardando…" : "Crear cupón"}</PrimaryButton>
          </div>
        </form>
      </AdminCard>
      <div className="mt-4 space-y-2">
        {coupons.length === 0 ? <p className="text-[13px] text-[#66736a] dark:text-muted-foreground">Todavía no hay cupones.</p> : null}
        {coupons.map((coupon) => (
          <div key={coupon.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#e5e8e3] px-4 py-3 text-sm dark:border-border">
            <span className={coupon.active ? "" : "text-[#66736a] line-through dark:text-muted-foreground"}>
              <strong>{coupon.code}</strong>
              {" · "}
              {coupon.kind === "percent" ? `${coupon.value}%` : formatPENCents(coupon.value)}
              {coupon.minSubtotalCents > 0 ? ` · desde ${formatPEN(coupon.minSubtotalCents / 100)}` : ""}
              {" · "}
              {coupon.maxUses === null ? `${coupon.usedCount} usos` : `${coupon.usedCount}/${coupon.maxUses} usos`}
              {" · "}
              {formatExpiry(coupon.expiresAt)}
              {coupon.active ? "" : " · inactivo"}
            </span>
            {coupon.active ? (
              <GhostButton type="button" onClick={async () => {
                try {
                  await api.delete(`admin/coupons?id=${coupon.id}`);
                  await load();
                } catch (error) {
                  toast.error(await readApiError(error, "No se pudo desactivar el cupón"));
                }
              }}>Desactivar</GhostButton>
            ) : null}
          </div>
        ))}
      </div>
    </AdminShell>
  );
}
