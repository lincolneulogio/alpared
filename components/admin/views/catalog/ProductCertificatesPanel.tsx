"use client";

import { useRef, useState, type FormEvent } from "react";
import { ExternalLink, FileText, Trash2 } from "lucide-react";

import { AdminCard, PrimaryButton, adminInput, useConfirm } from "@/components/admin";
import { CERTIFICATE_TYPES, CERTIFICATE_TYPE_LABELS, isCertificateType } from "@/lib/catalog/certificates";
import { EMPTY_CERTIFICATE_DRAFT, useProductCertificates, type CertificateDraft } from "./useProductCertificates";

const ACCEPTED_FILES = "application/pdf,image/jpeg,image/png,image/webp";

/** Certificados del artículo (SENASA, sanidad, registro genealógico) que se publican en la ficha. */
export function ProductCertificatesPanel({ productId }: { productId: string }) {
  const { certificates, loading, busy, error, add, remove } = useProductCertificates(productId);
  const [draft, setDraft] = useState<CertificateDraft>(EMPTY_CERTIFICATE_DRAFT);
  const fileInput = useRef<HTMLInputElement>(null);
  const { confirm, dialog } = useConfirm();

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (await add(draft)) {
      setDraft(EMPTY_CERTIFICATE_DRAFT);
      if (fileInput.current) fileInput.current.value = "";
    }
  }

  return (
    <AdminCard title={`Certificados (${certificates.length})`}>
      <p className="mb-4 text-[12.5px] text-[#66736a] dark:text-muted-foreground">
        Se muestran en la ficha del artículo y cualquier visitante puede abrirlos. Sube PDF o imágenes JPG, PNG o WebP de hasta 8 MB.
      </p>
      {error ? <p role="alert" className="mb-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-[12.5px] text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">{error}</p> : null}

      <form noValidate onSubmit={(event) => void submit(event)} className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <label className="block text-[12.5px] font-bold">Tipo
          <select
            value={draft.type}
            onChange={(event) => { if (isCertificateType(event.target.value)) setDraft({ ...draft, type: event.target.value }); }}
            className={`${adminInput} mt-1.5 font-normal`}
          >
            {CERTIFICATE_TYPES.map((type) => <option key={type} value={type}>{CERTIFICATE_TYPE_LABELS[type]}</option>)}
          </select>
        </label>
        <label className="block text-[12.5px] font-bold">Nombre visible
          <input maxLength={120} value={draft.name} placeholder="Ej.: Certificado sanitario 2026" onChange={(event) => setDraft({ ...draft, name: event.target.value })} className={`${adminInput} mt-1.5 font-normal`} />
        </label>
        <label className="block text-[12.5px] font-bold">Archivo
          <input ref={fileInput} type="file" accept={ACCEPTED_FILES} onChange={(event) => setDraft({ ...draft, file: event.target.files?.[0] ?? null })} className={`${adminInput} mt-1.5 font-normal file:mr-2 file:rounded file:border-0 file:bg-[#eef3ec] file:px-2 file:py-1 file:text-[12px]`} />
        </label>
        <div className="flex items-end">
          <PrimaryButton type="submit" disabled={busy} className="w-full">{busy ? "Subiendo…" : "Publicar certificado"}</PrimaryButton>
        </div>
      </form>

      <ul className="mt-5 divide-y divide-[#eef0ec] dark:divide-[#304036]">
        {loading ? <li className="py-3 text-[12.5px] text-[#66736a]">Cargando certificados…</li> : null}
        {!loading && certificates.length === 0 ? <li className="py-3 text-[12.5px] text-[#66736a]">Este artículo aún no tiene certificados publicados.</li> : null}
        {certificates.map((certificate) => (
          <li key={certificate.id} className="flex items-center gap-3 py-3">
            <FileText size={18} className="shrink-0 text-primary" aria-hidden />
            <div className="min-w-0 flex-1">
              <p className="truncate text-[13px] font-semibold">{certificate.name}</p>
              <p className="text-[11.5px] text-[#66736a]">{CERTIFICATE_TYPE_LABELS[certificate.type] ?? certificate.type}</p>
            </div>
            <a href={certificate.url} target="_blank" rel="noopener noreferrer" className="rounded p-2 text-[#475467] hover:bg-[#f4f6f0]" aria-label={`Abrir ${certificate.name}`}>
              <ExternalLink size={15} />
            </a>
            <button
              type="button"
              disabled={busy}
              onClick={() => confirm({
                title: "Quitar certificado",
                text: `¿Quitar «${certificate.name}» de la ficha? También se borrará el archivo.`,
                action: () => void remove(certificate),
              })}
              className="rounded p-2 text-red-600 hover:bg-red-50 disabled:opacity-50"
              aria-label={`Quitar ${certificate.name}`}
            >
              <Trash2 size={15} />
            </button>
          </li>
        ))}
      </ul>
      {dialog}
    </AdminCard>
  );
}
