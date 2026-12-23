import type { User } from "@repo/types";
import type { ReactNode } from "react";

export type ModalProps = {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
  /** When set, shown as secondary line under the title */
  user?: User;
};

export function Modal({ open, title, onClose, children, user }: ModalProps) {
  if (!open) {
    return null;
  }

  return (
    <div
      role="presentation"
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 1000,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "rgba(28, 25, 23, 0.45)",
      }}
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
        style={{
          minWidth: 280,
          maxWidth: "min(520px, 92vw)",
          padding: 20,
          borderRadius: 10,
          background: "var(--card, #fff)",
          color: "var(--card-foreground, inherit)",
          boxShadow: "0 20px 50px rgba(0,0,0,0.2)",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <header
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
            marginBottom: 12,
          }}
        >
          <div>
            <h2 id="modal-title" style={{ margin: 0, fontSize: "1.1rem" }}>
              {title}
            </h2>
            {user ? (
              <p style={{ margin: "4px 0 0", fontSize: "0.85rem", color: "var(--muted-foreground, #64748b)" }}>
                {user.name}
              </p>
            ) : null}
          </div>
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            style={{
              border: "none",
              background: "transparent",
              fontSize: "1.25rem",
              lineHeight: 1,
              cursor: "pointer",
            }}
          >
            ×
          </button>
        </header>
        <div>{children}</div>
      </div>
    </div>
  );
}
