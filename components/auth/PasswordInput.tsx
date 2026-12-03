"use client";

import { useState } from "react";
import { Eye, EyeOff, Lock } from "lucide-react";

interface PasswordInputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "type"> {
  id?: string;
  label?: string;
}

export function PasswordInput({
  id = "password",
  label = "Contraseña",
  className,
  ...props
}: PasswordInputProps) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="space-y-1.5">
      <label
        htmlFor={id}
        className="block text-sm font-medium text-[#344054]"
      >
        {label}
      </label>
      <div className="relative">
        <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#98A2B3]">
          <Lock size={18} />
        </span>

        <input
          id={id}
          type={visible ? "text" : "password"}
          className={[
            "h-[48px] w-full rounded-xl border border-[#D0D5DD] bg-white pl-10 pr-11 text-[14.5px] text-[#101828] outline-none",
            "placeholder:text-[#98A2B3]",
            "transition-colors duration-150",
            "focus:border-[#064B38] focus:ring-2 focus:ring-[#064B38]/10",
            className ?? "",
          ]
            .filter(Boolean)
            .join(" ")}
          placeholder="••••••••"
          {...props}
        />

        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? "Ocultar contraseña" : "Mostrar contraseña"}
          className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#98A2B3] transition-colors hover:text-[#064B38]"
        >
          {visible ? <EyeOff size={18} /> : <Eye size={18} />}
        </button>
      </div>
    </div>
  );
}
