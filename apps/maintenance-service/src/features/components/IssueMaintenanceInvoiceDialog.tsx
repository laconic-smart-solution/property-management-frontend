import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@repo/ui";
import { CheckCircle2, Receipt } from "lucide-react";

function formatThb(amount: number | undefined): string {
  if (amount == null || !Number.isFinite(amount)) return "—";
  return amount.toLocaleString(undefined, {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });
}

function formatLong(iso: string | undefined): string {
  if (!iso?.trim()) return "—";
  try {
    return new Date(iso).toLocaleString(undefined, {
      dateStyle: "medium",
      timeStyle: "short",
    });
  } catch {
    return iso;
  }
}

type SlipRowProps = { label: string; value: string; emphasize?: boolean };

function SlipRow({ label, value, emphasize = false }: SlipRowProps) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-dashed border-border/80 py-2.5 last:border-0">
      <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
        {label}
      </span>
      <span
        className={
          emphasize
            ? "text-right text-base font-semibold tabular-nums text-foreground"
            : "max-w-[60%] text-right text-sm font-medium text-foreground"
        }
      >
        {value}
      </span>
    </div>
  );
}

export type IssueMaintenanceInvoiceDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  busy?: boolean;
  ticketNumber: string;
  title: string;
  entityLabel: string;
  customerChargeThb: number;
  totalMaintenanceThb?: number;
  customerConfirmedAt?: string;
  onConfirm: () => void;
};

/** Read-only customer-confirmed charge summary before issuing the tax invoice. */
export function IssueMaintenanceInvoiceDialog({
  open,
  onOpenChange,
  busy = false,
  ticketNumber,
  title,
  entityLabel,
  customerChargeThb,
  totalMaintenanceThb,
  customerConfirmedAt,
  onConfirm,
}: IssueMaintenanceInvoiceDialogProps) {
  const managementThb =
    totalMaintenanceThb != null &&
    Number.isFinite(totalMaintenanceThb) &&
    totalMaintenanceThb > customerChargeThb
      ? totalMaintenanceThb - customerChargeThb
      : null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="gap-0 overflow-hidden p-0 sm:max-w-md">
        <DialogHeader className="space-y-1 border-b border-border px-6 py-5 text-left">
          <DialogTitle className="text-lg">Approve & issue invoice</DialogTitle>
          <DialogDescription className="text-sm leading-relaxed">
            Review the customer-confirmed charge below, then issue the tax invoice and notify
            them to pay online.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 px-6 py-5">
          <div className="overflow-hidden rounded-xl border-2 border-dashed border-teal-200/90 bg-gradient-to-b from-teal-50/80 to-card shadow-sm">
            <div className="flex items-center gap-2 border-b border-teal-100 bg-teal-50/90 px-4 py-3">
              <Receipt className="size-4 shrink-0 text-teal-800" aria-hidden />
              <p className="text-xs font-semibold uppercase tracking-wider text-teal-900">
                Customer charge confirmation
              </p>
              <CheckCircle2
                className="ml-auto size-4 shrink-0 text-teal-700"
                aria-hidden
              />
            </div>
            <div className="px-4 py-3">
              <SlipRow label="Request ref." value={ticketNumber} />
              <SlipRow label="Subject" value={title} />
              <SlipRow label="Location" value={entityLabel} />
              <SlipRow label="Confirmed on" value={formatLong(customerConfirmedAt)} />
              <SlipRow
                label="Amount due (customer)"
                value={`฿ ${formatThb(customerChargeThb)} THB`}
                emphasize
              />
              {totalMaintenanceThb != null ? (
                <SlipRow
                  label="Total job cost"
                  value={`฿ ${formatThb(totalMaintenanceThb)} THB`}
                />
              ) : null}
              {managementThb != null ? (
                <SlipRow
                  label="Management portion"
                  value={`฿ ${formatThb(managementThb)} THB`}
                />
              ) : null}
            </div>
          </div>
          <p className="text-xs leading-relaxed text-muted-foreground">
            Amounts are locked to what the customer agreed to. To change the charge, wait for
            a new negotiation cycle or contact the customer offline.
          </p>
        </div>

        <DialogFooter className="flex-col-reverse gap-2 border-t border-border bg-muted/30 px-6 py-4 sm:flex-row sm:justify-end">
          <Button
            type="button"
            variant="outline"
            disabled={busy}
            onClick={() => onOpenChange(false)}
            className="w-full sm:w-auto"
          >
            Cancel
          </Button>
          <Button
            type="button"
            disabled={busy}
            onClick={onConfirm}
            className="w-full sm:w-auto"
          >
            {busy ? "Issuing…" : "Issue tax invoice"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
