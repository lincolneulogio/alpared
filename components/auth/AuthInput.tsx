import React from "react";

interface AuthInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  id: string;
  label: string;
  icon?: React.ReactNode;
}

export function AuthInput({ id, label, icon, className, ...props }: AuthInputProps) {
  return (
    <div className="space-y-1.5">
      <label
        htmlFor={id}
        className="block text-sm font-medium text-[#344054]"
      >
        {label}
      </label>
      <div className="relative">
        {icon && (
          <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#98A2B3]">
            {icon}
          </span>
        )}
        <input
          id={id}
          className={[
            "h-[48px] w-full rounded-xl border border-[#D0D5DD] bg-white px-4 text-[14.5px] text-[#101828] outline-none",
            "placeholder:text-[#98A2B3]",
            "transition-colors duration-150",
            "focus:border-[#064B38] focus:ring-2 focus:ring-[#064B38]/10",
            icon ? "pl-10" : "",
            className ?? "",
          ]
            .filter(Boolean)
            .join(" ")}
          {...props}
        />
      </div>
    </div>
  );
}
