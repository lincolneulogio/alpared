"use client";

import { CheckCircle2, Circle } from "lucide-react";

interface Requirement {
  label: string;
  met: boolean;
}

interface PasswordRequirementsProps {
  password: string;
}

export function PasswordRequirements({ password }: PasswordRequirementsProps) {
  const requirements: Requirement[] = [
    { label: "Mínimo 10 caracteres", met: password.length >= 10 },
    { label: "Una letra mayúscula", met: /[A-Z]/.test(password) },
    { label: "Un número", met: /[0-9]/.test(password) },
    { label: "Un carácter especial (ej. @, #., !, $)", met: /[^A-Za-z0-9]/.test(password) },
  ];

  if (!password) return null;

  return (
    <ul className="space-y-1 rounded-xl border border-[#E4E7EC] bg-[#F9FAFB] px-4 py-3">
      {requirements.map(({ label, met }) => (
        <li key={label} className="flex items-center gap-2">
          {met ? (
            <CheckCircle2 size={14} className="shrink-0 text-[#12B76A]" />
          ) : (
            <Circle size={14} className="shrink-0 text-[#D0D5DD]" />
          )}
          <span className={`text-[12.5px] ${met ? "text-[#027A48]" : "text-[#667085]"}`}>
            {label}
          </span>
        </li>
      ))}
    </ul>
  );
}
