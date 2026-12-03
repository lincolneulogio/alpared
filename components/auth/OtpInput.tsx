"use client";

import * as React from "react";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";

export interface OtpInputProps {
  length?: number;
  value: string[] | string;
  onChange: (value: string[] | string) => void;
  disabled?: boolean;
}

/**
 * Componente OtpInput para códigos de verificación (Better Auth, recuperación de clave).
 * Construido sobre `input-otp` para máxima accesibilidad, soporte de autocompletado SMS y navegación fluida.
 */
export function OtpInput({ length = 6, value, onChange, disabled }: OtpInputProps) {
  const isArray = Array.isArray(value);
  const stringValue = isArray ? value.join("") : (value ?? "");

  const handleValueChange = (nextStr: string) => {
    if (isArray) {
      const nextArr = Array.from({ length }, (_, i) => nextStr[i] ?? "");
      onChange(nextArr);
    } else {
      onChange(nextStr);
    }
  };

  return (
    <div className="mx-auto flex w-full max-w-[360px] justify-center">
      <InputOTP
        maxLength={length}
        value={stringValue}
        onChange={handleValueChange}
        disabled={disabled}
      >
        <InputOTPGroup>
          {Array.from({ length }).map((_, idx) => (
            <InputOTPSlot key={idx} index={idx} />
          ))}
        </InputOTPGroup>
      </InputOTP>
    </div>
  );
}
