"use client";

import { useState } from "react";
import { Check, Copy, Download } from "lucide-react";

/** Códigos de respaldo de un solo uso, con copia y descarga en texto plano. */
export function BackupCodesList({ codes }: { codes: readonly string[] }): React.JSX.Element {
  const [copied, setCopied] = useState(false);
  const text = codes.join("\n");

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  function download() {
    const blob = new Blob([`Códigos de respaldo de AlpaRed (cada uno sirve una sola vez)\n\n${text}\n`], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "alpared-codigos-de-respaldo.txt";
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="rounded-xl border border-[#eba61a]/40 bg-[#fffbeb] p-4">
      <p className="text-[13.5px] font-semibold text-[#92400e]">Guarda estos códigos en un lugar seguro</p>
      <p className="mt-1 text-[13px] leading-relaxed text-[#92400e]">
        Te permiten ingresar si pierdes el teléfono. Cada código sirve una sola vez y no volveremos a mostrarlos.
      </p>
      <ul className="mt-3 grid grid-cols-2 gap-1.5 font-mono text-[13.5px] text-[#101828]" aria-label="Códigos de respaldo">
        {codes.map((code) => (
          <li key={code} className="rounded-lg bg-white px-2.5 py-1.5 text-center">{code}</li>
        ))}
      </ul>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" onClick={() => void copy()} className="inline-flex items-center gap-1.5 rounded-lg border border-[#D0D5DD] bg-white px-3 py-1.5 text-[13px] font-semibold text-[#064B38] hover:border-[#064B38]">
          {copied ? <Check size={15} aria-hidden="true" /> : <Copy size={15} aria-hidden="true" />}
          {copied ? "Copiados" : "Copiar"}
        </button>
        <button type="button" onClick={download} className="inline-flex items-center gap-1.5 rounded-lg border border-[#D0D5DD] bg-white px-3 py-1.5 text-[13px] font-semibold text-[#064B38] hover:border-[#064B38]">
          <Download size={15} aria-hidden="true" /> Descargar .txt
        </button>
      </div>
    </div>
  );
}
