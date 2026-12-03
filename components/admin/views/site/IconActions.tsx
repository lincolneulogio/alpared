import { Pencil, Trash2 } from "lucide-react";

type Props = { label: string } & Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "aria-label" | "className" | "type" | "children">;

export function EditIconButton({ label, ...props }: Props): React.JSX.Element {
  return (
    <button {...props} type="button" aria-label={label} className="rounded-md p-1.5 transition-colors hover:bg-[#f4f6f0] hover:text-primary disabled:opacity-50 dark:hover:bg-muted dark:hover:text-[#a6d7b2]">
      <Pencil size={14} />
    </button>
  );
}

export function DeleteIconButton({ label, ...props }: Props): React.JSX.Element {
  return (
    <button {...props} type="button" aria-label={label} className="rounded-md p-1.5 text-red-500 transition-colors hover:bg-red-50 disabled:opacity-50 dark:text-red-400 dark:hover:bg-red-950/40">
      <Trash2 size={14} />
    </button>
  );
}
