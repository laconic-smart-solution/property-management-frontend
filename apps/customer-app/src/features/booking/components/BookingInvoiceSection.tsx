import {
  CheckCircle2,
  Download,
  ExternalLink,
  FileText,
  Receipt,
  RefreshCw,
} from "lucide-react";
import { Link } from "react-router-dom";
import type { UseMutationResult } from "@tanstack/react-query";
import { Button, cn, showToast, Skeleton } from "@repo/ui";
import { extractApiErrorMessage } from "@repo/booking-reservation";
import type {
  CustomerInvoice,
  CustomerInvoiceCheckoutResponse,
} from "@customer-app/shared/types/customer-invoice.types";
import {
  isCustomerTaxInvoicePaid,
  isCustomerTaxInvoiceUnpaidForModifyCancel,
} from "@customer-app/shared/types/customer-invoice.types";
import { useCustomerOrganization } from "@customer-app/shared/context/CustomerOrganizationContext";

function formatBaht(amount: number): string {
  return amount.toLocaleString(undefined, {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });
}

function invoiceStatusBadgeClass(status: CustomerInvoice["status"]): string {
  switch (status) {
    case "PAID":
      return "bg-emerald-50 text-emerald-900 ring-emerald-200/80";
    case "PENDING":
      return "bg-sky-50 text-sky-900 ring-sky-200/80";
    case "CANCELLED":
    case "FAILED":
      return "bg-muted text-muted-foreground ring-border";
    case "REFUNDED":
      return "bg-slate-50 text-slate-800 ring-slate-200/80";
    case "OVERDUE":
      return "bg-red-50 text-red-900 ring-red-200/80";
    default:
      return "bg-amber-50 text-amber-900 ring-amber-200/80";
  }
}

function invoiceStatusLabel(status: CustomerInvoice["status"]): string {
  switch (status) {
    case "PAID":
      return "Paid";
    case "PENDING":
      return "Pending review";
    case "CANCELLED":
      return "Cancelled";
    case "REFUNDED":
      return "Refunded";
    case "OVERDUE":
      return "Overdue";
    case "ISSUED":
      return "Unpaid";
    case "FAILED":
      return "Failed";
    default:
      return status;
  }
}

function formatInvoiceDate(iso: string | undefined): string {
  if (!iso?.trim()) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export type BookingInvoiceSectionProps = {
  bookingReferenceDisplay: string;
  bookingId?: string;
  /** Replaces the default "Booking ref." label (e.g. "Request ref." for maintenance). */
  invoiceReferenceLabel?: string;
  /**
   * When the invoice is paid, "View receipt" uses this path. If omitted, uses
   * `bookings/{bookingId}/receipt` when `bookingId` is set.
   */
  paidReceiptHref?: string;
  invoice: CustomerInvoice | null | undefined;
  invoiceLoading: boolean;
  checkoutInvoiceMutation: UseMutationResult<
    CustomerInvoiceCheckoutResponse,
    Error,
    { invoiceId: number }
  >;
  /** Temporary: `PATCH` tax-invoice status to `PAID` while online payment is not integrated. */
  confirmInvoicePaidMutation: UseMutationResult<
    CustomerInvoice,
    Error,
    { invoiceId: number }
  >;
  /** `section` — full card on the page. `popover` — compact body for PopoverContent (no outer card). */
  variant?: "section" | "popover";
};

export function BookingInvoiceSection({
  bookingReferenceDisplay,
  bookingId,
  invoiceReferenceLabel = "Booking ref.",
  paidReceiptHref,
  invoice,
  invoiceLoading,
  checkoutInvoiceMutation,
  confirmInvoicePaidMutation,
  variant = "section",
}: BookingInvoiceSectionProps) {
  const { orgHref } = useCustomerOrganization();
  const resolvedReceiptPath =
    paidReceiptHref?.trim() ||
    (bookingId?.trim() ? orgHref(`bookings/${bookingId}/receipt`) : "");
  const invoiceStatus = invoice?.status ?? "ISSUED";
  /** ISSUED/OVERDUE only — do not require `payniRedirectUrl` on the cached row: API often omits it until Payni session exists; checkout refetches detail. */
  const canPay =
    isCustomerTaxInvoiceUnpaidForModifyCancel(invoiceStatus) &&
    typeof invoice?.id === "number";

  /** Compact summary for popover: number, date, ref., status, paid on. */
  const popoverSummaryDl = !invoice ? null : (
    <dl className="space-y-1.5 text-sm">
      <div className="flex justify-between gap-3">
        <dt className="text-muted-foreground">Invoice no.</dt>
        <dd className="text-right font-mono text-xs font-medium text-foreground">
          {invoice.invoiceNumber || "—"}
        </dd>
      </div>
      <div className="flex justify-between gap-3">
        <dt className="text-muted-foreground">Date</dt>
        <dd className="text-xs font-medium text-foreground">
          {formatInvoiceDate(invoice.bookingDate || invoice.createdAt)}
        </dd>
      </div>
      <div className="flex justify-between gap-3">
        <dt className="text-muted-foreground">{invoiceReferenceLabel}</dt>
        <dd className="text-right font-mono text-xs font-medium text-foreground">
          {invoice.bookingReference || bookingReferenceDisplay}
        </dd>
      </div>
      <div className="flex justify-between gap-3">
        <dt className="text-muted-foreground">Status</dt>
        <dd>
          <span
            className={cn(
              "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1",
              invoiceStatusBadgeClass(invoice.status),
            )}
          >
            {invoiceStatusLabel(invoice.status)}
          </span>
        </dd>
      </div>
      {isCustomerTaxInvoicePaid(invoice.status) && invoice.paidAt ? (
        <div className="flex justify-between gap-3">
          <dt className="text-muted-foreground">Paid on</dt>
          <dd className="text-xs font-medium text-foreground">
            {formatInvoiceDate(invoice.paidAt)}
          </dd>
        </div>
      ) : null}
    </dl>
  );

  const buttonClass =
    variant === "popover"
      ? "w-full gap-2 min-h-9 sm:min-h-9"
      : "w-full gap-2 sm:min-h-11";
  const buttonClassFlex =
    variant === "popover"
      ? "w-full gap-2 min-h-9 sm:min-h-9 sm:flex-1"
      : "w-full gap-2 sm:min-h-11 sm:flex-1";

  const actionBlock = (
    <div
      className={cn(
        "space-y-2 border-t border-border",
        variant === "popover" ? "pt-3" : "pt-4",
      )}
    >
      {isCustomerTaxInvoicePaid(invoice?.status) ? (
        <div
          className={cn(
            "flex flex-col gap-2",
            variant === "popover" ? "" : "sm:flex-row sm:flex-wrap",
          )}
        >
          {resolvedReceiptPath ? (
            <Button asChild variant="outline" className={buttonClassFlex}>
              <Link to={resolvedReceiptPath}>
                <FileText className="size-4" />
                View receipt
              </Link>
            </Button>
          ) : null}
          {invoice?.invoicePdfUrl?.trim() ? (
            <Button asChild variant="outline" className={buttonClassFlex}>
              <a href={invoice?.invoicePdfUrl} target="_blank" rel="noreferrer">
                <Download className="size-4" />
                Invoice PDF
              </a>
            </Button>
          ) : null}
        </div>
      ) : (
        <div
          className={cn(
            "grid grid-cols-1 gap-2",
            variant === "popover" ? "" : "sm:grid-cols-2 sm:gap-3",
          )}
        >
          {canPay ? (
            <div className="space-y-2">
              <Button
                type="button"
                className={buttonClass}
                disabled={
                  checkoutInvoiceMutation.isPending ||
                  confirmInvoicePaidMutation.isPending
                }
                onClick={async () => {
                  if (!invoice?.id) return;
                  try {
                    const checkout = await checkoutInvoiceMutation.mutateAsync({
                      invoiceId: invoice.id,
                    });
                    if (checkout.redirectUrl?.trim()) {
                      window.open(checkout.redirectUrl, "_blank");
                      showToast.success({
                        title: "Redirecting to payment",
                      });
                    } else {
                      showToast.error({
                        title: "Payment link not ready",
                        description:
                          "We could not open the payment page. The link may not be available yet — try again shortly or contact support.",
                      });
                    }
                  } catch (err: unknown) {
                    showToast.error({
                      title: "Could not start payment",
                      description: extractApiErrorMessage(err),
                    });
                  }
                }}
              >
                {checkoutInvoiceMutation.isPending ? (
                  <>
                    <RefreshCw className="size-4 animate-spin" />
                    Processing…
                  </>
                ) : (
                  <>
                    <ExternalLink className="size-4" />
                    Pay Now
                  </>
                )}
              </Button>
              <p className="text-center text-[10px] text-muted-foreground sm:text-left">
                Until online payment is available, you can mark this invoice as
                paid here (temporary).
              </p>
              <Button
                type="button"
                variant="outline"
                className={buttonClass}
                disabled={
                  checkoutInvoiceMutation.isPending ||
                  confirmInvoicePaidMutation.isPending
                }
                onClick={async () => {
                  if (!invoice?.id) return;
                  try {
                    await confirmInvoicePaidMutation.mutateAsync({
                      invoiceId: invoice.id,
                    });
                    showToast.success({
                      title: "Invoice marked as paid",
                    });
                  } catch (err: unknown) {
                    showToast.error({
                      title: "Could not update invoice",
                      description: extractApiErrorMessage(err),
                    });
                  }
                }}
              >
                {confirmInvoicePaidMutation.isPending ? (
                  <>
                    <RefreshCw className="size-4 animate-spin" />
                    Confirming…
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="size-4" />
                    Confirm
                  </>
                )}
              </Button>
            </div>
          ) : null}

          {invoice?.invoicePdfUrl?.trim() ? (
            <Button asChild variant="outline" className={buttonClass}>
              <a href={invoice?.invoicePdfUrl} target="_blank" rel="noreferrer">
                <Download className="size-4" />
                Invoice PDF
              </a>
            </Button>
          ) : null}
        </div>
      )}
    </div>
  );

  const body = (
    <>
      {variant === "section" ? (
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex size-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Receipt className="size-4" />
            </span>
            <div>
              <h2 className="text-sm font-semibold text-foreground">
                {isCustomerTaxInvoicePaid(invoice?.status)
                  ? "Payment completed"
                  : "Tax invoice"}
              </h2>
              <p className="text-xs text-muted-foreground">
                {isCustomerTaxInvoicePaid(invoice?.status)
                  ? "Thank you. Your payment was successful."
                  : "Billing for this booking"}
              </p>
            </div>
          </div>
          {invoice && !isCustomerTaxInvoicePaid(invoice.status) ? (
            <span
              className={cn(
                "inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ring-1",
                invoiceStatusBadgeClass(invoice.status),
              )}
            >
              {invoiceStatusLabel(invoice.status)}
            </span>
          ) : null}
        </div>
      ) : null}

      <div
        className={cn(
          variant === "section" ? "mt-4" : "mt-0",
          variant === "popover" && "pt-0",
        )}
      >
        {invoiceLoading ? (
          <div className="space-y-3">
            <Skeleton className="h-8 w-40" />
            <Skeleton className="h-4 w-56" />
            <Skeleton className="h-4 w-32" />
          </div>
        ) : !invoice ? (
          <div className="rounded-xl border border-dashed border-border bg-muted/30 px-4 py-5 text-center">
            <p className="text-sm font-medium text-foreground">
              Tax invoice not issued yet
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              You will see it here once it has been issued for this booking.
            </p>
          </div>
        ) : variant === "popover" ? (
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <Receipt className="size-3.5" />
              </span>
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  {isCustomerTaxInvoicePaid(invoice.status)
                    ? "Amount paid"
                    : "Amount due"}
                </p>
                <p className="text-lg font-semibold tabular-nums text-foreground">
                  ฿{formatBaht(invoice.amount ?? 0)}
                  <span className="ml-1.5 text-xs font-normal text-muted-foreground">
                    {invoice.currencyCode || "THB"}
                  </span>
                </p>
              </div>
            </div>
            {popoverSummaryDl}
            {actionBlock}
          </div>
        ) : (
          <div className="space-y-4">
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                {isCustomerTaxInvoicePaid(invoice.status)
                  ? "Amount paid"
                  : "Amount due"}
              </p>
              <p className="mt-1 text-lg font-semibold tabular-nums text-foreground">
                ฿{formatBaht(invoice.amount ?? 0)}
                <span className="ml-1.5 text-xs font-normal text-muted-foreground">
                  {invoice.currencyCode || "THB"}
                </span>
              </p>
            </div>

            <dl className="space-y-2 text-sm">
              <div className="flex justify-between gap-3">
                <dt className="text-muted-foreground">Invoice no.</dt>
                <dd className="font-mono text-xs font-medium text-foreground">
                  {invoice.invoiceNumber || "—"}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-muted-foreground">{invoiceReferenceLabel}</dt>
                <dd className="font-mono text-xs font-medium text-foreground">
                  {invoice.bookingReference || bookingReferenceDisplay}
                </dd>
              </div>
              {isCustomerTaxInvoicePaid(invoice.status) &&
              invoice.paymentProvider ? (
                <div className="flex justify-between gap-3">
                  <dt className="text-muted-foreground">Paid via</dt>
                  <dd className="text-right text-xs font-medium text-foreground">
                    {invoice.paymentProvider}
                  </dd>
                </div>
              ) : null}
              {isCustomerTaxInvoicePaid(invoice.status) && invoice.paidAt ? (
                <div className="flex justify-between gap-3">
                  <dt className="text-muted-foreground">Paid on</dt>
                  <dd className="text-xs font-medium text-foreground">
                    {formatInvoiceDate(invoice.paidAt)}
                  </dd>
                </div>
              ) : null}
            </dl>

            {actionBlock}
          </div>
        )}
      </div>
    </>
  );

  if (variant === "popover") {
    return (
      <div className="max-w-[min(100vw-2rem,20rem)] sm:max-w-sm">{body}</div>
    );
  }

  return (
    <section className="rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-5">
      {body}
    </section>
  );
}
