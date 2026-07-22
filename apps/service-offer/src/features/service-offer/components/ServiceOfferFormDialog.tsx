import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@repo/ui";
import { ServiceOfferForm } from "@service-offer/features/service-offer/components/ServiceOfferForm";
import { useSvoServiceOffer } from "@service-offer/shared/queries/svo-service-offer.query";
import type { SvoServiceOffer } from "@service-offer/shared/types/svo-api.types";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** `null` = create mode; set id to edit. */
  editing: SvoServiceOffer | null;
};

/** Create / edit service dialog — form chunk loads only while mounted. */
export function ServiceOfferFormDialog({ open, onOpenChange, editing }: Props) {
  const isEdit = editing != null;
  const detailQ = useSvoServiceOffer(open && isEdit ? editing.id : undefined);
  const service = isEdit ? (detailQ.data ?? editing) : null;
  const waitingForDetail = isEdit && detailQ.isLoading && !detailQ.data;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex h-[min(85vh,760px)] w-[min(720px,94vw)] max-w-[min(720px,94vw)] flex-col gap-0 overflow-hidden p-0">
        <DialogHeader className="shrink-0 border-b border-border px-6 py-4 text-left">
          <DialogTitle>{isEdit ? "Edit service" : "Add service"}</DialogTitle>
          <DialogDescription>
            {isEdit
              ? (service?.serviceName ?? "Update pricing, billing, and agreement files.")
              : "Create a new service and set how it is billed."}
          </DialogDescription>
        </DialogHeader>

        <div className="min-h-0 flex-1 overflow-y-auto px-6 py-4">
          {waitingForDetail ? (
            <p className="text-sm text-muted-foreground">Loading service…</p>
          ) : isEdit && (detailQ.isError || !service) ? (
            <p className="text-sm text-destructive">Could not load this service for editing.</p>
          ) : (
            <ServiceOfferForm
              mode={isEdit ? "edit" : "create"}
              service={service}
              onCancel={() => onOpenChange(false)}
              onSuccess={() => onOpenChange(false)}
            />
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
