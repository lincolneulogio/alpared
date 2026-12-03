import React from "react";

interface AuthLayoutProps {
  children: React.ReactNode;
}

export function AuthLayout({ children }: AuthLayoutProps) {
  return (
    // Mobile/tablet: column (brand panel on top, form below)
    // Desktop lg+: row (side by side)
    <div className="auth-shell flex min-h-dvh w-full flex-col overflow-x-clip bg-[#EDEEE9] lg:flex-row">
      {children}
    </div>
  );
}
