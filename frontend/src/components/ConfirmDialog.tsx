import { useEffect, useRef, type ReactNode } from "react";
import { Spinner } from "./ui";

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  /** The consequence in one sentence or two (mockups.md, Components). */
  children: ReactNode;
  confirmLabel: string;
  cancelLabel: string;
  /** Style of the confirm button: danger for irreversible actions. */
  danger?: boolean;
  /** The button is disabled while the request runs, so a double click cannot repeat it (FR14). */
  busy?: boolean;
  confirmDisabled?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

/** Modal built on the native <dialog>: focus is trapped inside and Escape closes it. */
export function ConfirmDialog({
  open,
  title,
  children,
  confirmLabel,
  cancelLabel,
  danger,
  busy,
  confirmDisabled,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useRef(`dlg-${Math.random().toString(36).slice(2, 8)}`).current;

  useEffect(() => {
    const dlg = ref.current;
    if (!dlg) return;
    if (open && !dlg.open) dlg.showModal();
    if (!open && dlg.open) dlg.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      className="dialog"
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) onCancel();
      }}
    >
      {open && (
        <div className="dialog-body">
          <h2 id={titleId}>{title}</h2>
          <div className="dialog-text">{children}</div>
          <div className="dialog-actions">
            <button type="button" className="btn btn-ghost" onClick={onCancel} disabled={busy}>
              {cancelLabel}
            </button>
            <button
              type="button"
              className={`btn ${danger ? "btn-danger" : "btn-primary"}`}
              onClick={onConfirm}
              disabled={busy || confirmDisabled}
              aria-busy={busy}
            >
              {busy ? <Spinner label="Working" /> : null}
              {confirmLabel}
            </button>
          </div>
        </div>
      )}
    </dialog>
  );
}
