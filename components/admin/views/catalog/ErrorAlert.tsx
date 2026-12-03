import type { ReactNode } from "react";

const plain = "rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700";
const adaptive = `${plain} dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300`;

export function ErrorAlert({ children, adaptiveTheme = false }: { children: ReactNode; adaptiveTheme?: boolean }) {
  return (
    <p role="alert" className={adaptiveTheme ? adaptive : plain}>
      {children}
    </p>
  );
}
