"use client";

import { Phone } from "lucide-react";

interface PhoneInputProps {
  id?: string;
  label?: string;
  required?: boolean;
}

export function PhoneInput({
  id = "phone",
  label = "Teléfono",
  required,
}: PhoneInputProps) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-sm font-medium text-[#344054]">
        {label}
        {required && <span className="ml-0.5 text-red-500">*</span>}
      </label>
      <div className="flex h-[48px] w-full overflow-hidden rounded-xl border border-[#D0D5DD] bg-white transition-colors focus-within:border-[#064B38] focus-within:ring-2 focus-within:ring-[#064B38]/10">
        {/* Country prefix */}
        <div className="flex shrink-0 items-center gap-1.5 border-r border-[#E4E7EC] px-3">
          <Phone size={15} className="text-[#98A2B3]" />
          {/* Peru flag */}
          <span className="text-base leading-none" aria-label="Perú">🇵🇪</span>
          <span className="text-[13px] font-medium text-[#344054]">+51</span>
        </div>
        {/* Number input */}
        <input
          id={id}
          name="phoneNumber"
          autoComplete="tel-national"
          type="tel"
          placeholder="987 654 321"
          className="flex-1 bg-transparent px-3 text-[14.5px] text-[#101828] outline-none placeholder:text-[#98A2B3]"
        />
      </div>
    </div>
  );
}
