import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@repo/ui";
import { lazy, Suspense } from "react";

const ServiceOfferContractDetailPage = lazy(async () => {
  const m = await import("@repo/service-offer");
  return { default: m.ServiceOfferContractDetailPage };
});

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  contractId: number;
  onDeleted?: () => void;
  onEdit?: (contractId: number) => void;
  onDuplicated?: (contractId: number) => void;
};

/** Fixed-size contract detail dialog — mounts detail only while open. */
export function ContractDetailDialog({
  open,
  onOpenChange,
  contractId,
  onDeleted,
  onEdit,
  onDuplicated,
}: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex h-[min(85vh,860px)] w-[min(980px,96vw)] max-w-[min(980px,96vw)] flex-col gap-0 overflow-hidden p-0">
        <DialogHeader className="sr-only">
          <DialogTitle>Contract #{contractId}</DialogTitle>
          <DialogDescription>Service contract detail</DialogDescription>
        </DialogHeader>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4 sm:px-6">
          {open ? (
            <Suspense
              fallback={
                <p className="text-sm text-muted-foreground">Loading contract…</p>
              }
            >
              <ServiceOfferContractDetailPage
                contractId={contractId}
                embedded
                onClose={() => onOpenChange(false)}
                onDeleted={onDeleted}
                onEdit={onEdit}
                onDuplicated={onDuplicated}
              />
            </Suspense>
          ) : null}
        </div>
      </DialogContent>
    </Dialog>
  );
}
