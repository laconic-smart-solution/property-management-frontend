import {
  Button,
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogOverlay,
  DialogPortal,
  DialogTitle,
  cn,
} from "@repo/ui";
import { X } from "lucide-react";

export function AppDialog({
  open,
  onOpenChange,
  title,
  description,
  children,
  footer,
  className,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  className?: string;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogPortal>
        <DialogOverlay
          className={cn(
            "bg-stone-900/40 backdrop-blur-sm",
          )}
        />
        <DialogContent
          className={cn(
            "w-[min(560px,92vw)] max-h-[min(720px,90vh)] overflow-y-auto border-stone-200 bg-white p-6 shadow-xl sm:max-w-[min(560px,92vw)]",
            className,
          )}
        >
          <div className="flex items-start justify-between gap-4">
            <div>
              <DialogTitle className="text-lg font-semibold text-stone-900">
                {title}
              </DialogTitle>
              {description ? (
                <DialogDescription className="mt-1 text-sm text-stone-500">
                  {description}
                </DialogDescription>
              ) : null}
            </div>
            <DialogClose asChild>
              <button
                type="button"
                className="rounded-md p-1 text-stone-400 hover:bg-stone-100 hover:text-stone-700"
                aria-label="Close"
              >
                <X className="size-5" />
              </button>
            </DialogClose>
          </div>
          <div className="mt-5 space-y-4">{children}</div>
          {footer ? <div className="mt-6 flex justify-end gap-2">{footer}</div> : null}
        </DialogContent>
      </DialogPortal>
    </Dialog>
  );
}

export function DialogActions({
  onCancel,
  onSave,
  saveLabel = "Save",
  cancelLabel = "Cancel",
  saving,
  /** When set, primary button is `type="submit"` for this form id (use with `<form id={...}>`). */
  submitFormId,
}: {
  onCancel: () => void;
  /** Omit when using `submitFormId` so the form's submit handler runs. */
  onSave?: () => void;
  saveLabel?: string;
  cancelLabel?: string;
  saving?: boolean;
  submitFormId?: string;
}) {
  return (
    <>
      <Button type="button" variant="outline" onClick={onCancel}>
        {cancelLabel}
      </Button>
      <Button
        type={submitFormId ? "submit" : "button"}
        form={submitFormId}
        onClick={submitFormId ? undefined : onSave}
        disabled={saving}
      >
        {saveLabel}
      </Button>
    </>
  );
}
