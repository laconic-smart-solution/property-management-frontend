import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Skeleton,
  cn,
} from "@repo/ui";
import { AlertTriangle, CheckCircle2, Receipt, Wrench } from "lucide-react";
import type { MaintenanceTicketTaxInvoiceSummary } from "../../shared/services/maintenance-billing.service";
import {
  isMaintenanceInvoiceAwaitingPayment,
  isMaintenanceInvoicePaid,
  maintenanceInvoiceStatusBadgeClass,
  maintenanceInvoiceStatusLabel,
} from "../../lib/maintenance-invoice-display";

function formatThb(amount: number | null | undefined): string {
  if (amount == null || !Number.isFinite(amount)) return "—";
  return amount.toLocaleString(undefined, {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });
}

function formatLong(iso: string | null | undefined): string {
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
        className={cn(
          "max-w-[60%] text-right text-sm font-medium text-foreground",
          emphasize && "text-base font-semibold tabular-nums",
        )}
      >
        {value}
      </span>
    </div>
  );
}

export type StartMaintenanceWorkDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  busy?: boolean;
  ticketNumber: string;
  title: string;
  entityLabel: string;
  invoice: MaintenanceTicketTaxInvoiceSummary | null | undefined;
  invoiceLoading?: boolean;
  onConfirm: () => void;
};

export function StartMaintenanceWorkDialog({
  open,
  onOpenChange,
  busy = false,
  ticketNumber,
  title,
  entityLabel,
  invoice,
  invoiceLoading = false,
  onConfirm,
}: StartMaintenanceWorkDialogProps) {
  const paid = invoice != null && isMaintenanceInvoicePaid(invoice.status);
  const awaitingPayment =
    invoice != null && isMaintenanceInvoiceAwaitingPayment(invoice.status);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="gap-0 overflow-hidden p-0 sm:max-w-lg">
        <DialogHeader className="space-y-1 border-b border-border px-6 py-5 text-left">
          <DialogTitle className="flex items-center gap-2 text-lg">
            <Wrench className="size-5 shrink-0 text-primary" aria-hidden />
            Start work on this request?
          </DialogTitle>
          <DialogDescription className="text-sm leading-relaxed">
            The ticket moves to <span className="font-medium text-foreground">Doing</span> and
            the linked unit is set to Maintenance status. Review payment below before you
            continue.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 px-6 py-5">
          {invoiceLoading ? (
            <div className="space-y-3 rounded-xl border border-border bg-muted/20 p-4">
              <Skeleton className="h-5 w-48" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-3/4" />
            </div>
          ) : invoice ? (
            <div className="overflow-hidden rounded-xl border-2 border-dashed border-border bg-gradient-to-b from-muted/40 to-card shadow-sm">
              <div className="flex flex-wrap items-center gap-2 border-b border-border bg-muted/50 px-4 py-3">
                <Receipt className="size-4 shrink-0 text-primary" aria-hidden />
                <p className="text-xs font-semibold uppercase tracking-wider text-foreground">
                  Tax invoice
                </p>
                <span
                  className={cn(
                    "ml-auto inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1",
                    maintenanceInvoiceStatusBadgeClass(invoice.status),
                  )}
                >
                  {maintenanceInvoiceStatusLabel(invoice.status)}
                </span>
              </div>
              <div className="px-4 py-3">
                <SlipRow
                  label="Invoice no."
                  value={invoice.taxInvoiceNumber ?? `#${invoice.id}`}
                />
                <SlipRow label="Request ref." value={ticketNumber} />
                <SlipRow label="Subject" value={title} />
                <SlipRow label="Location" value={entityLabel} />
                <SlipRow
                  label="Amount"
                  value={`฿ ${formatThb(invoice.grandTotalThb)} THB`}
                  emphasize
                />
                {paid && invoice.paidAt ? (
                  <SlipRow label="Paid on" value={formatLong(invoice.paidAt)} />
                ) : null}
              </div>
            </div>
          ) : (
            <div className="rounded-lg border border-dashed border-border bg-muted/30 px-4 py-3 text-sm text-muted-foreground">
              No tax invoice was found for this maintenance request.
            </div>
          )}

          {paid ? (
            <div className="flex gap-3 rounded-lg border border-emerald-200 bg-emerald-50/80 px-3 py-3 text-sm text-emerald-950">
              <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden />
              <p>
                <span className="font-semibold">Payment received.</span> You can start work
                with confidence that the customer has paid this invoice.
              </p>
            </div>
          ) : null}

          {awaitingPayment ? (
            <div
              className="flex gap-3 rounded-lg border border-amber-300 bg-amber-50 px-3 py-3 text-sm text-amber-950"
              role="alert"
            >
              <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-700" aria-hidden />
              <div className="space-y-1">
                <p className="font-semibold">Customer has not paid yet</p>
                <p className="leading-relaxed text-amber-900/90">
                  The invoice is{" "}
                  <span className="font-medium">
                    {maintenanceInvoiceStatusLabel(invoice.status).toLowerCase()}
                  </span>
                  . You may still start work, but the unit will show as Maintenance before
                  payment is collected.
                </p>
              </div>
            </div>
          ) : null}

          {!invoiceLoading && invoice == null ? (
            <p className="text-xs leading-relaxed text-muted-foreground">
              If you expected an invoice, confirm it was issued from the approved charge before
              starting work.
            </p>
          ) : null}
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
            disabled={busy || invoiceLoading}
            onClick={onConfirm}
            className={cn(
              "w-full sm:w-auto",
              awaitingPayment && "bg-amber-600 hover:bg-amber-600/90",
            )}
          >
            {busy
              ? "Starting…"
              : awaitingPayment
                ? "Start work anyway"
                : "Start work"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
