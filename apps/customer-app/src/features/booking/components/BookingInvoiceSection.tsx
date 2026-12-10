import { useState } from "react";
import { appHref } from "@customer-app/shared/lib/app-href";
import {
  Download,
  ExternalLink,
  FileText,
  Receipt,
  RefreshCw,
  Upload,
} from "lucide-react";
import { Link } from "react-router-dom";
import { useQueryClient, type UseMutationResult } from "@tanstack/react-query";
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

import { CustomerManualPaymentDialog } from "@customer-app/features/invoices/components/CustomerManualPaymentDialog";
import {
  customerInvoiceStatusBadgeClass,
  customerInvoiceStatusLabel,
} from "@customer-app/shared/lib/customer-invoice-status-label";
import { useSubmitMyInvoiceManualPayment } from "@customer-app/shared/queries/customer-invoice.query";
import { customerKeys } from "@customer-app/shared/queries/customer.query-keys";
import {
  openPayniCheckoutWindow,
  watchPayniInvoicePaid,
} from "@customer-app/shared/utils/payni-checkout";

function formatBaht(amount: number): string {
  return amount.toLocaleString(undefined, {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });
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
  variant = "section",
}: BookingInvoiceSectionProps) {
  const qc = useQueryClient();
  const manualPaymentMutation = useSubmitMyInvoiceManualPayment();
  const [manualPayOpen, setManualPayOpen] = useState(false);
  const [payniFallbackUrl, setPayniFallbackUrl] = useState<string | null>(null);
  const resolvedReceiptPath =
    paidReceiptHref?.trim() ||
    (bookingId?.trim() ? appHref(`bookings/${bookingId}/receipt`) : "");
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
              customerInvoiceStatusBadgeClass(invoice.status),
            )}
          >
            {customerInvoiceStatusLabel(invoice.status)}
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
  const payButtonClass =
    variant === "popover" ? "w-full gap-2 min-h-9" : "w-full gap-2 min-h-11";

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
            "grid gap-2",
            canPay ? "grid-cols-2" : "grid-cols-1",
            variant === "popover" ? "" : "sm:gap-3",
          )}
        >
          {canPay ? (
            <>
              <Button
                type="button"
                className={payButtonClass}
                disabled={
                  checkoutInvoiceMutation.isPending ||
                  manualPaymentMutation.isPending
                }
                onClick={async () => {
                  if (!invoice?.id) return;
                  try {
                    const checkout = await checkoutInvoiceMutation.mutateAsync({
                      invoiceId: invoice.id,
                    });
                    if (checkout.redirectUrl?.trim()) {
                      const popup = openPayniCheckoutWindow(checkout.redirectUrl);
                      if (popup) {
                        setPayniFallbackUrl(null);
                        showToast.success({ title: "Complete payment in the Payni window" });
                      } else {
                        setPayniFallbackUrl(checkout.redirectUrl.trim());
                        showToast.error({
                          title: "Pop-up blocked",
                          description: "Use Open payment page below to continue to checkout.",
                        });
                      }
                      
                      watchPayniInvoicePaid({
                        invoiceId: invoice.id,
                        popup,
                        onPaid: () => {
                          showToast.success({ title: "Payment received" });
                          void qc.invalidateQueries({
                            queryKey: customerKeys.all,
                          });
                        },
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
              <Button
                type="button"
                variant="outline"
                className={payButtonClass}
                disabled={
                  checkoutInvoiceMutation.isPending ||
                  manualPaymentMutation.isPending
                }
                onClick={() => setManualPayOpen(true)}
              >
                <Upload className="size-4" />
                Manual pay
              </Button>
            </>
          ) : null}

          {invoice?.invoicePdfUrl?.trim() ? (
            <Button
              asChild
              variant="outline"
              className={cn(payButtonClass, canPay && "sm:col-span-2")}
            >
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

  const payniFallback = payniFallbackUrl ? (
    <div className="mt-3 space-y-2 rounded-xl border border-brass/40 bg-brass-soft p-3 text-xs text-brass-ink">
      <p className="font-medium">Your browser blocked the payment window.</p>
      <Button asChild size="sm" variant="outline" className="w-full gap-2 bg-card">
        <a href={payniFallbackUrl} target="_blank" rel="noreferrer">
          <ExternalLink className="size-3.5" />
          Open payment page
        </a>
      </Button>
    </div>
  ) : null;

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
                customerInvoiceStatusBadgeClass(invoice.status),
              )}
            >
              {customerInvoiceStatusLabel(invoice.status)}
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
            {payniFallback}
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

            {payniFallback}
          {actionBlock}
          </div>
        )}
      </div>
    </>
  );

  const manualPaymentDialog = (
    <CustomerManualPaymentDialog
      open={manualPayOpen}
      onOpenChange={setManualPayOpen}
      invoiceId={invoice?.id ?? null}
      invoiceLabel={invoice?.invoiceNumber?.trim() || undefined}
      onSuccess={() => setManualPayOpen(false)}
    />
  );

  if (variant === "popover") {
    return (
      <>
        <div className="max-w-[min(100vw-2rem,20rem)] sm:max-w-sm">{body}</div>
        {manualPaymentDialog}
      </>
    );
  }

  return (
    <>
      <section className="rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-5">
        {body}
      </section>
      {manualPaymentDialog}
    </>
  );
}
