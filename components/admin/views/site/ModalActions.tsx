import { GhostButton, PrimaryButton } from "@/components/admin";

type Props = {
  onCancel: () => void;
  /** Deshabilita el botón de guardar. */
  disabled?: boolean;
  /** Deshabilita el botón de cancelar. */
  cancelDisabled?: boolean;
  busy?: boolean;
  submitLabel?: string;
  className?: string;
};

/** Pie estándar de los modales de edición: Cancelar + Guardar. */
export function ModalActions({ onCancel, disabled, cancelDisabled, busy, submitLabel = "Guardar", className = "" }: Props): React.JSX.Element {
  return (
    <div className={`grid grid-cols-2 gap-2 ${className}`.trim()}>
      <GhostButton disabled={cancelDisabled} onClick={onCancel}>Cancelar</GhostButton>
      <PrimaryButton type="submit" disabled={disabled}>{busy ? "Guardando…" : submitLabel}</PrimaryButton>
    </div>
  );
}
