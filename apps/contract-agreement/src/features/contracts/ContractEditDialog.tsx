import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@repo/ui";
import { lazy, Suspense } from "react";

const ServiceOfferContractEditPage = lazy(async () => {
  const m = await import("@repo/service-offer");
  return { default: m.ServiceOfferContractEditPage };
});

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  contractId: number;
  onSaved?: (contractId: number) => void;
};

/** Fixed-size edit-contract dialog — mounts form only while open. */
export function ContractEditDialog({
  open,
  onOpenChange,
  contractId,
  onSaved,
}: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex h-[min(85vh,860px)] w-[min(980px,96vw)] max-w-[min(980px,96vw)] flex-col gap-0 overflow-hidden p-0">
        <DialogHeader className="shrink-0 border-b border-border px-6 py-4 text-left">
          <DialogTitle>Edit contract #{contractId}</DialogTitle>
          <DialogDescription>
            Update contract details without leaving the list.
          </DialogDescription>
        </DialogHeader>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4 sm:px-6">
          {open ? (
            <Suspense
              fallback={
                <p className="text-sm text-muted-foreground">Loading form…</p>
              }
            >
              <ServiceOfferContractEditPage
                contractId={contractId}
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
