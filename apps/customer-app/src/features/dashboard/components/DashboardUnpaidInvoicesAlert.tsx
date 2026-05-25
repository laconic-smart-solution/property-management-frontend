import { useState } from "react";
import { Link } from "react-router-dom";
import { AlertTriangle, ChevronRight, ExternalLink, Upload } from "lucide-react";
import { Button, cn, Skeleton } from "@repo/ui";
import { CustomerManualPaymentDialog } from "@customer-app/features/invoices/components/CustomerManualPaymentDialog";
import type { CustomerTaxInvoiceListItem } from "@customer-app/shared/services/customer-invoice.service";

function formatBaht(amount: number): string {
  return amount.toLocaleString(undefined, {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });
}

function statusStripeClass(status: string): string {
  if (status === "OVERDUE") {
    return "bg-red-600 dark:bg-red-500";
  }
  return "bg-amber-500 dark:bg-amber-500";
}

function rowBadgeClass(status: string): string {
  if (status === "OVERDUE") {
    return "bg-red-100 text-red-900 ring-red-200/80 dark:bg-red-950/60 dark:text-red-100 dark:ring-red-800/50";
  }
  return "bg-amber-100 text-amber-950 ring-amber-200/80 dark:bg-amber-950/50 dark:text-amber-100 dark:ring-amber-800/50";
}

function rowStatusLabel(status: string): string {
  if (status === "OVERDUE") return "Overdue";
  if (status === "ISSUED") return "Unpaid";
  return status;
}

type DashboardUnpaidInvoicesAlertProps = {
  orgHref: (path: string) => string;
  invoices: CustomerTaxInvoiceListItem[];
  isLoading: boolean;
  checkoutPending: boolean;
  manualPaymentPending?: boolean;
  onPayNow: (inv: CustomerTaxInvoiceListItem) => void;
};

const MAX_VISIBLE = 4;

export function DashboardUnpaidInvoicesAlert({
  orgHref,
  invoices,
  isLoading,
  checkoutPending,
  manualPaymentPending = false,
  onPayNow,
}: DashboardUnpaidInvoicesAlertProps) {
  const [manualPayInvoice, setManualPayInvoice] =
    useState<CustomerTaxInvoiceListItem | null>(null);

  if (isLoading) {
    return (
      <div className="overflow-hidden rounded-2xl border border-amber-500/35 bg-amber-50/50 shadow-md dark:border-amber-500/25 dark:bg-amber-950/20">
        <div className="h-1 w-full bg-amber-500/70 dark:bg-amber-500/50" aria-hidden />
        <div className="p-4 sm:p-5">
          <Skeleton className="h-5 w-48" />
          <Skeleton className="mt-2 h-4 w-full max-w-md" />
          <Skeleton className="mt-4 h-14 w-full rounded-xl" />
        </div>
      </div>
    );
  }

  if (invoices.length === 0) return null;

  const visible = invoices.slice(0, MAX_VISIBLE);
  const moreCount = invoices.length - visible.length;

  return (
    <>
    <section
      className="overflow-hidden rounded-2xl border-2 border-amber-500/45 bg-linear-to-br from-amber-50 via-card to-orange-50/40 shadow-lg ring-1 ring-amber-500/20 dark:border-red-900/50 dark:from-red-950/45 dark:via-card dark:to-red-950/25 dark:ring-red-500/15"
      aria-labelledby="dashboard-unpaid-invoices-heading"
    >
      <div
        className={cn(
          "h-1.5 w-full",
          invoices.some((i) => i.status === "OVERDUE")
            ? "bg-gradient-to-r from-red-600 via-amber-500 to-red-600 dark:from-red-500 dark:via-amber-600 dark:to-red-500"
            : "bg-gradient-to-r from-amber-500 via-orange-400 to-amber-500",
        )}
        aria-hidden
      />
      <div className="flex flex-col gap-4 p-4 sm:flex-row sm:items-start sm:justify-between sm:gap-6 sm:p-5">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-500/20 text-amber-800 dark:bg-red-500/20 dark:text-red-100">
              <AlertTriangle className="size-5" aria-hidden />
            </span>
            <h2
              id="dashboard-unpaid-invoices-heading"
              className="text-base font-bold tracking-tight text-amber-950 dark:text-amber-50"
            >
              {invoices.length === 1 ? "Invoice needs payment" : "Invoices need payment"}
            </h2>
          </div>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-amber-950/85 dark:text-amber-100/85">
            You have{" "}
            <span className="font-semibold text-amber-950 dark:text-amber-50">
              {invoices.length} unpaid issued invoice{invoices.length === 1 ? "" : "s"}
            </span>
            . Pay now to stay current and avoid interruptions.
          </p>
        </div>
        <Button
          asChild
          variant="outline"
          size="sm"
          className="shrink-0 border-amber-800/25 bg-card/80 text-amber-950 hover:bg-card dark:border-amber-400/20 dark:text-amber-50 dark:hover:bg-amber-950/30"
        >
          <Link
            to={orgHref("invoices")}
            className="inline-flex items-center gap-1 font-semibold"
          >
            All invoices
            <ChevronRight className="size-3.5" aria-hidden />
          </Link>
        </Button>
      </div>

      <ul className="divide-y divide-amber-800/10 dark:divide-red-500/15">
        {visible.map((inv) => (
          <li
            key={inv.id}
            className="flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5"
          >
            <div className="flex min-w-0 flex-1 items-start gap-3">
              <span
                className={cn("mt-1.5 h-2 w-2 shrink-0 rounded-full", statusStripeClass(inv.status))}
                aria-hidden
              />
              <div className="min-w-0">
                <Link
                  to={orgHref(`invoices/${inv.id}`)}
                  className="font-semibold text-foreground underline-offset-2 hover:underline"
                >
                  {inv.invoiceNumber?.trim() || `Invoice #${inv.id}`}
                </Link>
                <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
                  <span>
                    {inv.documentDate
                      ? new Date(inv.documentDate).toLocaleDateString(undefined, {
                          year: "numeric",
                          month: "short",
                          day: "numeric",
                        })
                      : "—"}
                  </span>
                  {inv.bookingReference ? (
                    <>
                      <span className="text-muted-foreground/50">·</span>
                      <span className="truncate">Ref {inv.bookingReference}</span>
                    </>
                  ) : null}
                </div>
              </div>
            </div>
            <div className="flex shrink-0 flex-wrap items-center gap-2 sm:justify-end">
              <span
                className={cn(
                  "rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide ring-1",
                  rowBadgeClass(inv.status),
                )}
              >
                {rowStatusLabel(inv.status)}
              </span>
              <span className="tabular-nums text-sm font-bold text-foreground">
                ฿{formatBaht(inv.amount)} {inv.currencyCode}
              </span>
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="gap-1.5 font-semibold"
                disabled={checkoutPending || manualPaymentPending}
                onClick={() => setManualPayInvoice(inv)}
              >
                <Upload className="size-3.5" aria-hidden />
                Manual pay
              </Button>
              <Button
                type="button"
                size="sm"
                className="gap-1.5 bg-red-600 font-semibold text-white shadow-md hover:bg-red-700 dark:bg-red-600 dark:hover:bg-red-500"
                disabled={checkoutPending || manualPaymentPending}
                onClick={() => onPayNow(inv)}
              >
                <ExternalLink className="size-3.5" aria-hidden />
                Pay now
              </Button>
            </div>
          </li>
        ))}
      </ul>

      {moreCount > 0 ? (
        <div className="border-t border-amber-800/10 px-4 py-3 text-center dark:border-red-500/15 sm:px-5">
          <Link
            to={orgHref("invoices")}
            className="text-xs font-semibold text-amber-900 hover:underline dark:text-amber-200"
          >
            +{moreCount} more on the invoices page →
          </Link>
        </div>
      ) : null}
    </section>
    <CustomerManualPaymentDialog
      open={manualPayInvoice != null}
      onOpenChange={(open) => {
        if (!open) setManualPayInvoice(null);
      }}
      invoiceId={manualPayInvoice?.id ?? null}
      invoiceLabel={
        manualPayInvoice?.invoiceNumber?.trim() ||
        (manualPayInvoice ? `Invoice #${manualPayInvoice.id}` : undefined)
      }
      onSuccess={() => setManualPayInvoice(null)}
    />
    </>
  );
}
