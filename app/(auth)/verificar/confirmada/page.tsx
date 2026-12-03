import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { AuthLayout } from "@/components/auth/AuthLayout";
import { AuthBrandPanel } from "@/components/auth/AuthBrandPanel";
import { AuthCard } from "@/components/auth/AuthCard";
import { buttonVariants } from "@/components/ui/button";

/** Envelope with green checkmark illustration */
function VerifiedIllustration() {
  return (
    <svg
      width="130"
      height="120"
      viewBox="0 0 130 120"
      fill="none"
      aria-hidden="true"
    >
      {/* Decorative dots / dashes */}
      <g fill="#22C55E" opacity="0.7">
        <circle cx="18" cy="38" r="3" />
        <circle cx="112" cy="38" r="3" />
        <rect x="63" y="4" width="4" height="10" rx="2" />
        <rect x="63" y="106" width="4" height="10" rx="2" />
        <rect x="4" y="57" width="10" height="4" rx="2" />
        <rect x="116" y="57" width="10" height="4" rx="2" />
        <rect
          x="22"
          y="18"
          width="8"
          height="3"
          rx="1.5"
          transform="rotate(45 22 18)"
        />
        <rect
          x="100"
          y="18"
          width="8"
          height="3"
          rx="1.5"
          transform="rotate(-45 100 18)"
        />
      </g>

      {/* Envelope body */}
      <rect x="20" y="38" width="90" height="62" rx="6" fill="#E8F5EE" />

      {/* Envelope flap (open) */}
      <path
        d="M20 44 L65 72 L110 44"
        stroke="#A7D8BC"
        strokeWidth="1.5"
        fill="none"
      />

      {/* Envelope inner shadow lines */}
      <line x1="20" y1="100" x2="48" y2="76" stroke="#C6E8D5" strokeWidth="1.2" />
      <line x1="110" y1="100" x2="82" y2="76" stroke="#C6E8D5" strokeWidth="1.2" />

      {/* Green checkmark badge */}
      <circle cx="65" cy="42" r="20" fill="#16A34A" />
      <circle cx="65" cy="42" r="18" fill="#22C55E" />
      {/* Checkmark */}
      <path
        d="M55 42 L62 49 L76 35"
        stroke="white"
        strokeWidth="3.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    </svg>
  );
}

export default function CuentaVerificadaPage() {
  return (
    <AuthLayout>
      <AuthBrandPanel />

      <AuthCard>
        {/* Illustration */}
        <div className="mb-4 flex justify-center">
          <VerifiedIllustration />
        </div>

        {/* Heading + subtitle */}
        <div className="mb-7 text-center">
          <h1 className="font-outfit text-[26px] sm:text-[30px] font-bold leading-tight tracking-tight text-[#064B38]">
            ¡Cuenta verificada!
          </h1>
          <p className="mt-2.5 text-[14.5px] leading-relaxed text-[#475467]">
            Tu cuenta ha sido verificada correctamente. Ahora puedes iniciar
            sesión y explorar todo nuestro catálogo.
          </p>
        </div>

        {/* Actions */}
        <div className="space-y-3">
          <Link
            href="/login"
            className={buttonVariants({
              className:
                "h-[52px] w-full rounded-xl bg-[#064B38] text-[14.5px] font-semibold text-white transition-colors hover:bg-[#103B23]",
            })}
          >
            Iniciar sesión
            <ArrowRight size={18} className="ml-1.5" />
          </Link>

          <Link
            href="/"
            className={buttonVariants({
              variant: "outline",
              className:
                "h-[52px] w-full rounded-xl border border-[#D0D5DD] bg-white text-[14.5px] font-semibold text-[#344054] transition-colors hover:bg-[#F9FAFB] hover:border-[#064B38]/30",
            })}
          >
            Ir al inicio
          </Link>
        </div>
      </AuthCard>
    </AuthLayout>
  );
}
