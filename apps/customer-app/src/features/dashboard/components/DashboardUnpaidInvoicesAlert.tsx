import { useState } from "react";
import { appHref } from "@customer-app/shared/lib/app-href";
import { Link } from "react-router-dom";
import { AlertTriangle, ExternalLink, Upload } from "lucide-react";
import { Button, cn, Skeleton } from "@repo/ui";
import { CustomerManualPaymentDialog } from "@customer-app/features/invoices/components/CustomerManualPaymentDialog";
import { CustomerInvoiceListItemPrimary } from "@customer-app/features/invoices/components/CustomerInvoiceListItemPrimary";
import { useInvoiceListEnrichment } from "@customer-app/features/invoices/hooks/use-invoice-list-enrichment";
import { invoiceDisplayLabel } from "@customer-app/features/invoices/lib/invoice-list-labels";
import type { CustomerTaxInvoiceListItem } from "@customer-app/shared/services/customer-invoice.service";

function formatBaht(amount: number): string {
  return amount.toLocaleString(undefined, {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });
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
  appHref: (path: string) => string;
  invoices: CustomerTaxInvoiceListItem[];
  isLoading: boolean;
  checkoutPending: boolean;
  manualPaymentPending?: boolean;
  onPayNow: (inv: CustomerTaxInvoiceListItem) => void;
};

const MAX_VISIBLE = 3;

export function DashboardUnpaidInvoicesAlert({
  appHref,
  invoices,
  isLoading,
  checkoutPending,
  manualPaymentPending = false,
  onPayNow,
}: DashboardUnpaidInvoicesAlertProps) {
  const [manualPayInvoice, setManualPayInvoice] =
    useState<CustomerTaxInvoiceListItem | null>(null);
  const { labelsForRow } = useInvoiceListEnrichment(invoices);

  if (isLoading) {
    return (
      <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
        <Skeleton className="h-4 w-32" />
        <Skeleton className="mt-3 h-8 w-40" />
        <Skeleton className="mt-4 h-14 w-full rounded-xl" />
      </div>
    );
  }

  if (invoices.length === 0) return null;

  const visible = invoices.slice(0, MAX_VISIBLE);
  const moreCount = invoices.length - visible.length;
  const overdue = invoices.filter((i) => i.status === "OVERDUE");
  const total = invoices.reduce((sum, inv) => sum + (inv.amount || 0), 0);
  const currency = invoices[0]?.currencyCode || "THB";

  return (
    <>
      <section
        className={cn(
          "overflow-hidden rounded-2xl border bg-card shadow-sm",
          overdue.length > 0 ? "border-red-200" : "border-amber-200",
        )}
        aria-labelledby="dashboard-unpaid-invoices-heading"
      >
        <div
          className={cn(
            "h-1 w-full",
            overdue.length > 0 ? "bg-red-500" : "bg-amber-500",
          )}
          aria-hidden
        />
        <div className="flex items-start justify-between gap-3 border-b border-border px-4 py-4 sm:px-5">
          <div>
            <p className="text-xs font-medium text-muted-foreground">Payments due</p>
            <h2
              id="dashboard-unpaid-invoices-heading"
              className="mt-1 text-2xl font-semibold tabular-nums tracking-tight text-foreground"
            >
              ฿{formatBaht(total)}
            </h2>
            <p className="mt-1 text-xs text-muted-foreground">
              {currency} · {invoices.length} invoice{invoices.length === 1 ? "" : "s"}
            </p>
          </div>
          <Button asChild variant="outline" size="sm">
            <Link to={appHref("invoices")}>Review all</Link>
          </Button>
        </div>

        {overdue.length > 0 ? (
          <div className="mx-4 mt-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 dark:border-red-900/50 dark:bg-red-950/30 sm:mx-5">
            <AlertTriangle className="mt-0.5 size-4 shrink-0 text-red-700 dark:text-red-300" />
            <p className="text-xs leading-relaxed text-red-900 dark:text-red-100">
              Action required: {overdue.length} overdue invoice
              {overdue.length === 1 ? "" : "s"}. Pay now to avoid interruptions.
            </p>
          </div>
        ) : null}

        <ul className="divide-y divide-border">
          {visible.map((inv) => {
            const labels = labelsForRow(inv);
            return (
              <li
                key={inv.id}
                className="flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5"
              >
                <div className="min-w-0 flex-1">
                  <CustomerInvoiceListItemPrimary
                    row={inv}
                    labels={labels}
                    detailHref={appHref(`invoices/${inv.id}`)}
                    className="min-w-0"
                  />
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
                  <span className="tabular-nums text-sm font-semibold text-foreground">
                    ฿{formatBaht(inv.amount)}
                  </span>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="gap-1.5"
                    disabled={checkoutPending || manualPaymentPending}
                    onClick={() => setManualPayInvoice(inv)}
                  >
                    <Upload className="size-3.5" aria-hidden />
                    Manual
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    className="gap-1.5"
                    disabled={checkoutPending || manualPaymentPending}
                    onClick={() => onPayNow(inv)}
                  >
                    <ExternalLink className="size-3.5" aria-hidden />
                    Pay now
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>

        {moreCount > 0 ? (
          <div className="border-t border-border px-4 py-3 text-center sm:px-5">
            <Link
              to={appHref("invoices")}
              className="text-xs font-medium text-primary hover:underline"
            >
              +{moreCount} more on invoices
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
          manualPayInvoice
            ? invoiceDisplayLabel(labelsForRow(manualPayInvoice))
            : undefined
        }
        onSuccess={() => setManualPayInvoice(null)}
      />
    </>
  );
}
