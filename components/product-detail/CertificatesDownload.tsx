import { Award, BadgeCheck, ExternalLink, FileText, ShieldCheck } from "lucide-react";

import type { CatalogCertificate } from "@/components/catalog/data";
import { certificateTypeLabel } from "@/lib/catalog/certificates";

function CertificateIcon({ type }: { type: string }) {
  if (type === "senasa") return <ShieldCheck size={18} aria-hidden />;
  if (type === "sanidad") return <BadgeCheck size={18} aria-hidden />;
  if (type === "genealogia") return <Award size={18} aria-hidden />;
  return <FileText size={18} aria-hidden />;
}

/** Documentos que respaldan el artículo; se abren en una pestaña nueva. */
export function CertificatesDownload({ certificates = [] }: { certificates?: CatalogCertificate[] }) {
  if (certificates.length === 0) return null;

  return (
    <section aria-labelledby="product-certificates-title" className="rounded-xl border border-[#e4ebe2] bg-white p-5 dark:border-[#304036] dark:bg-card">
      <h3 id="product-certificates-title" className="flex items-center gap-2 text-[15px] font-bold text-[#17251c] dark:text-[#e8efe9]">
        <Award size={18} className="text-primary dark:text-[#78c895]" aria-hidden />
        Certificados y documentos
      </h3>
      <p className="mt-1 text-[12.5px] text-[#66736a] dark:text-[#a4b0a7]">Documentos del productor que respaldan la sanidad y procedencia del animal.</p>
      <ul className="mt-4 grid gap-2.5 sm:grid-cols-2">
        {certificates.map((certificate) => (
          <li key={certificate.id}>
            <a
              href={certificate.url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-3 rounded-lg border border-[#eef0ec] p-3 transition-colors hover:border-primary hover:bg-[#f4f8f3] focus-visible:outline-2 focus-visible:outline-primary dark:border-[#304036] dark:hover:bg-[#1b3427]"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#eef3ec] text-primary dark:bg-[#1b3427] dark:text-[#78c895]">
                <CertificateIcon type={certificate.type} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[13px] font-semibold text-[#17251c] dark:text-[#e8efe9]">{certificate.name}</span>
                <span className="block text-[11.5px] text-[#66736a] dark:text-[#a4b0a7]">{certificateTypeLabel(certificate.type)}</span>
              </span>
              <ExternalLink size={15} className="shrink-0 text-[#66736a]" aria-hidden />
              <span className="sr-only">(se abre en una pestaña nueva)</span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
