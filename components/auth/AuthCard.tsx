import React from "react";

interface AuthCardProps {
  children: React.ReactNode;
  compact?: boolean;
}

export function AuthCard({ children, compact = false }: AuthCardProps) {
  return (
    <div
      className={`relative isolate flex flex-1 items-center justify-center bg-[#EDEEE9] dark:bg-background ${compact ? "px-4 py-4 sm:px-6 sm:py-5 lg:px-8 lg:py-2" : "px-4 py-8 sm:px-8 sm:py-10 lg:px-14 xl:px-20"}`}
      style={{
        backgroundImage: `
          radial-gradient(ellipse at 5% 45%, rgba(235,166,26,0.08) 0%, transparent 40%),
          radial-gradient(ellipse at 95% 80%, rgba(22,75,45,0.05) 0%, transparent 45%)
        `,
      }}
    >
      <div className={`w-full max-w-[500px] rounded-2xl border border-[#E3E7E1] bg-white shadow-[0_4px_6px_-1px_rgba(6,75,56,0.04),0_10px_40px_-8px_rgba(6,75,56,0.13),0_2px_8px_-2px_rgba(6,75,56,0.07)] ${compact ? "px-5 py-5 sm:px-7 sm:py-6 lg:py-3" : "px-6 py-8 sm:px-9 sm:py-9"}`}>
        {children}
      </div>
    </div>
  );
}
