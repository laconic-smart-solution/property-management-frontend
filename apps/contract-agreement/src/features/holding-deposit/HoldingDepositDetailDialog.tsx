import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@repo/ui";
import { lazy, Suspense } from "react";

const HoldingDepositDetailPage = lazy(async () => {
  const m = await import("@contract-agreement/pages/HoldingDepositDetailPage");
  return { default: m.HoldingDepositDetailPage };
});

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  agreementId: number;
  onEdit?: (agreementId: number) => void;
};

/** Fixed-size holding deposit detail dialog — mounts detail only while open. */
export function HoldingDepositDetailDialog({
  open,
  onOpenChange,
  agreementId,
  onEdit,
}: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex h-[min(85vh,860px)] w-[min(980px,96vw)] max-w-[min(980px,96vw)] flex-col gap-0 overflow-hidden p-0">
        <DialogHeader className="sr-only">
          <DialogTitle>Holding deposit #{agreementId}</DialogTitle>
          <DialogDescription>Holding deposit agreement detail</DialogDescription>
        </DialogHeader>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4 sm:px-6">
          {open ? (
            <Suspense
              fallback={
                <p className="text-sm text-muted-foreground">Loading agreement…</p>
              }
            >
              <HoldingDepositDetailPage
                agreementId={agreementId}
                embedded
                onClose={() => onOpenChange(false)}
                onEdit={onEdit}
              />
            </Suspense>
          ) : null}
        </div>
      </DialogContent>
    </Dialog>
  );
}
