import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@repo/ui";
import { lazy, Suspense } from "react";

const HoldingDepositFormPage = lazy(async () => {
  const m = await import("@contract-agreement/pages/HoldingDepositFormPage");
  return { default: m.HoldingDepositFormPage };
});

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** When set, opens edit mode for that agreement. */
  agreementId?: number;
  onSaved?: (savedId: number) => void;
};

/** Fixed-size create/edit holding deposit dialog — mounts form only while open. */
export function HoldingDepositFormDialog({
  open,
  onOpenChange,
  agreementId,
  onSaved,
}: Props) {
  const isEdit = agreementId != null;
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex h-[min(85vh,860px)] w-[min(980px,96vw)] max-w-[min(980px,96vw)] flex-col gap-0 overflow-hidden p-0">
        <DialogHeader className="shrink-0 border-b border-border px-6 py-4 text-left">
          <DialogTitle>
            {isEdit ? "Edit holding deposit" : "New holding deposit"}
          </DialogTitle>
          <DialogDescription>
            {isEdit
              ? "Update the agreement without leaving the list."
              : "Create a holding deposit agreement without leaving the list."}
          </DialogDescription>
        </DialogHeader>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4 sm:px-6">
          {open ? (
            <Suspense
              fallback={
                <p className="text-sm text-muted-foreground">Loading form…</p>
              }
            >
              <HoldingDepositFormPage
                agreementId={agreementId}
                embedded
                onCancel={() => onOpenChange(false)}
                onSuccess={(id) => {
                  onOpenChange(false);
                  onSaved?.(id);
                }}
              />
            </Suspense>
          ) : null}
        </div>
      </DialogContent>
    </Dialog>
  );
}
