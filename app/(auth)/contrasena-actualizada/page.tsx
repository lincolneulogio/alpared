import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { AuthLayout } from "@/components/auth/AuthLayout";
import { AuthBrandPanel } from "@/components/auth/AuthBrandPanel";
import { AuthCard } from "@/components/auth/AuthCard";
import { buttonVariants } from "@/components/ui/button";

/** Shield with checkmark + radial glow + decorative dashes */
function SuccessIllustration() {
  return (
    <svg
      width="130"
      height="130"
      viewBox="0 0 130 130"
      fill="none"
      aria-hidden="true"
    >
      {/* Soft radial glow behind shield */}
      <circle cx="65" cy="65" r="50" fill="#D1FAE5" opacity="0.5" />
      <circle cx="65" cy="65" r="36" fill="#A7F3D0" opacity="0.4" />

      {/* Decorative short dashes around the shield */}
      <g stroke="#22C55E" strokeWidth="2.5" strokeLinecap="round" opacity="0.7">
        <line x1="65" y1="6" x2="65" y2="14" />
        <line x1="65" y1="116" x2="65" y2="124" />
        <line x1="6" y1="65" x2="14" y2="65" />
        <line x1="116" y1="65" x2="124" y2="65" />
        <line x1="20" y1="20" x2="26" y2="26" />
        <line x1="104" y1="104" x2="110" y2="110" />
        <line x1="110" y1="20" x2="104" y2="26" />
        <line x1="26" y1="104" x2="20" y2="110" />
      </g>

      {/* Shield body */}
      <path
        d="M65 22 L90 32 L90 58 C90 74 78 86 65 92 C52 86 40 74 40 58 L40 32 Z"
        fill="url(#shieldGrad)"
      />

      {/* Shield gradient */}
      <defs>
        <linearGradient id="shieldGrad" x1="65" y1="22" x2="65" y2="92" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#22C55E" />
          <stop offset="100%" stopColor="#15803D" />
        </linearGradient>
      </defs>

      {/* Checkmark */}
      <path
        d="M53 57 L62 66 L78 50"
        stroke="white"
        strokeWidth="4"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    </svg>
  );
}

export default function ContrasenaActualizadaPage() {
  return (
    <AuthLayout>
      <AuthBrandPanel />

      <AuthCard>
        {/* Illustration */}
        <div className="mb-4 flex justify-center">
          <SuccessIllustration />
        </div>

        {/* Heading + subtitle */}
        <div className="mb-7 text-center">
          <h1 className="font-outfit text-[26px] sm:text-[30px] font-bold leading-tight tracking-tight text-[#064B38]">
            ¡Contraseña actualizada!
          </h1>
          <p className="mt-2.5 text-[14.5px] leading-relaxed text-[#475467]">
            Tu contraseña ha sido cambiada correctamente. Ahora puedes iniciar
            sesión con tu nueva contraseña.
          </p>
        </div>

        {/* Actions */}
        <div className="space-y-3">
          <Link
            href="/login"
            className={buttonVariants({
              className: "h-[52px] w-full rounded-xl bg-[#064B38] text-[14.5px] font-semibold text-white transition-colors hover:bg-[#103B23]",
            })}
          >
            Iniciar sesión
            <ArrowRight size={18} className="ml-1.5" />
          </Link>

          <Link
            href="/"
            className={buttonVariants({
              variant: "outline",
              className: "h-[52px] w-full rounded-xl border border-[#D0D5DD] bg-white text-[14.5px] font-semibold text-[#344054] transition-colors hover:bg-[#F9FAFB] hover:border-[#064B38]/30",
            })}
          >
            Ir al inicio
          </Link>
        </div>
      </AuthCard>
    </AuthLayout>
  );
}
