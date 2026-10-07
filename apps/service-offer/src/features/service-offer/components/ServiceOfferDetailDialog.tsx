import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@repo/ui";
import { ServiceOfferDetailContent } from "@service-offer/features/service-offer/components/ServiceOfferDetailContent";
import { useSvoServiceOffer } from "@service-offer/shared/queries/svo-service-offer.query";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  serviceId: string;
  onEdit?: () => void;
};

/** Fixed shell size so every service record opens at the same width/height. */
const DETAIL_DIALOG_CLASS =
  "flex h-[min(85vh,760px)] w-[min(720px,94vw)] max-w-[min(720px,94vw)] flex-col gap-0 overflow-hidden p-0";

/** View-only service dialog — mounts only when opened; fetches full detail by id. */
export function ServiceOfferDetailDialog({
  open,
  onOpenChange,
  serviceId,
  onEdit,
}: Props) {
  const { data: service, isLoading, isError, refetch } = useSvoServiceOffer(
    open ? serviceId : undefined,
  );
  const active = service?.status === "ACTIVE";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={DETAIL_DIALOG_CLASS}>
        <DialogHeader className="shrink-0 border-b border-border px-6 py-4 text-left">
          <DialogTitle className="inline-flex flex-wrap items-center gap-2">
            {service?.serviceName ?? "Service details"}
            {service ? (
              <span
                className={
                  active
                    ? "inline-flex rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-medium text-emerald-900"
                    : "inline-flex rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium text-muted-foreground"
                }
              >
                {service.status}
              </span>
            ) : null}
          </DialogTitle>
          <DialogDescription className="font-mono text-xs">
            {service?.serviceCode ?? "Loading service…"}
          </DialogDescription>
        </DialogHeader>

        <div className="min-h-0 flex-1 overflow-y-auto px-6 py-4">
          {isLoading ? (
            <p className="text-sm text-muted-foreground">Loading service…</p>
          ) : isError || !service ? (
            <div className="space-y-3">
              <p className="text-sm text-destructive">Could not load this service.</p>
              <Button type="button" size="sm" variant="outline" onClick={() => void refetch()}>
                Try again
              </Button>
            </div>
          ) : (
            <ServiceOfferDetailContent service={service} />
          )}
        </div>

        <DialogFooter className="shrink-0 border-t border-border px-6 py-4 sm:justify-between">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Close
          </Button>
          {onEdit && service ? (
            <Button
              type="button"
              onClick={() => {
                onOpenChange(false);
                onEdit();
              }}
            >
              Edit
            </Button>
          ) : null}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
