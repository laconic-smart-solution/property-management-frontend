import {
  Check,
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

type MarkPaidMutation = UseMutationResult<
  CustomerInvoice,
  Error,
  { invoiceId: number }
>;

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
    case "CANCELLED":
      return "bg-muted text-muted-foreground ring-border";
    default:
      return "bg-amber-50 text-amber-900 ring-amber-200/80";
  }
}

function invoiceStatusLabel(status: CustomerInvoice["status"]): string {
  switch (status) {
    case "PAID":
      return "Paid";
    case "CANCELLED":
      return "Cancelled";
    default:
      return "Unpaid";
  }
}

export type BookingInvoiceSectionProps = {
  bookingReferenceDisplay: string;
  bookingId?: string;
  invoice: CustomerInvoice | null | undefined;
  invoiceLoading: boolean;
  checkoutInvoiceMutation: UseMutationResult<
    CustomerInvoiceCheckoutResponse,
    Error,
    { invoiceId: number }
  >;
  markInvoicePaidMutation?: MarkPaidMutation;
  /** `section` — full card on the page. `popover` — compact body for PopoverContent (no outer card). */
  variant?: "section" | "popover";
};

export function BookingInvoiceSection({
  bookingReferenceDisplay,
  bookingId,
  invoice,
  invoiceLoading,
  checkoutInvoiceMutation,
  markInvoicePaidMutation,
  variant = "section",
}: BookingInvoiceSectionProps) {
  const invoiceStatus = invoice?.status ?? "PENDING";
  const canPay =
    invoiceStatus === "PENDING" && typeof invoice?.id === "number";

  const body = (
    <>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="flex size-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <Receipt className="size-4" />
          </span>
          <div>
            <h2 className="text-sm font-semibold text-foreground">Invoice</h2>
            <p className="text-xs text-muted-foreground">
              {invoice?.status === "PAID"
                ? "Payment completed"
                : "Billing for this booking"}
            </p>
          </div>
        </div>
        {invoice ? (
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

      <div className={variant === "popover" ? "mt-3" : "mt-4"}>
        {invoiceLoading ? (
          <div className="space-y-3">
            <Skeleton className="h-8 w-40" />
            <Skeleton className="h-4 w-56" />
            <Skeleton className="h-4 w-32" />
          </div>
        ) : !invoice ? (
          <div className="rounded-xl border border-dashed border-border bg-muted/30 px-4 py-5 text-center">
            <p className="text-sm font-medium text-foreground">
              Invoice is being prepared
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              You will be notified when it is ready for payment.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                {invoice.status === "PAID" ? "Amount paid" : "Amount due"}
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
                <dt className="text-muted-foreground">Booking ref.</dt>
                <dd className="font-mono text-xs font-medium text-foreground">
                  {invoice.bookingReference || bookingReferenceDisplay}
                </dd>
              </div>
              {invoice.status === "PAID" && invoice.paymentProvider ? (
                <div className="flex justify-between gap-3">
                  <dt className="text-muted-foreground">Paid via</dt>
                  <dd className="text-right text-xs font-medium text-foreground">
                    {invoice.paymentProvider}
                  </dd>
                </div>
              ) : null}
              {invoice.status === "PAID" && invoice.paidAt ? (
                <div className="flex justify-between gap-3">
                  <dt className="text-muted-foreground">Paid on</dt>
                  <dd className="text-xs font-medium text-foreground">
                    {new Date(invoice.paidAt).toLocaleDateString("en-GB", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    })}
                  </dd>
                </div>
              ) : null}
            </dl>

            <div className="space-y-2 border-t border-border pt-4">
              {invoice.status === "PAID" ? (
                <>
                  <div className="flex w-full items-center justify-center gap-2 rounded-lg border border-emerald-200/80 bg-emerald-50/80 py-2.5 text-sm font-medium text-emerald-900 sm:min-h-11">
                    <Check className="size-4 shrink-0" />
                    Payment complete
                  </div>
                  <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
                    {bookingId?.trim() ? (
                      <Button
                        asChild
                        variant="outline"
                        className="w-full gap-2 sm:min-h-11 sm:flex-1"
                      >
                        <Link to={`/bookings/${bookingId}/receipt`}>
                          <FileText className="size-4" />
                          View receipt
                        </Link>
                      </Button>
                    ) : null}
                    {invoice.invoicePdfUrl?.trim() ? (
                      <Button
                        asChild
                        variant="outline"
                        className="w-full gap-2 sm:min-h-11 sm:flex-1"
                      >
                        <a
                          href={invoice.invoicePdfUrl}
                          target="_blank"
                          rel="noreferrer"
                        >
                          <Download className="size-4" />
                          Invoice PDF
                        </a>
                      </Button>
                    ) : null}
                  </div>
                </>
              ) : (
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 sm:gap-3">
                  {canPay ? (
                    <Button
                      type="button"
                      className="w-full gap-2 sm:min-h-11"
                      disabled={
                        checkoutInvoiceMutation.isPending ||
                        Boolean(markInvoicePaidMutation?.isPending)
                      }
                      onClick={async () => {
                        if (!invoice?.id) return;
                        try {
                          const checkout =
                            await checkoutInvoiceMutation.mutateAsync({
                              invoiceId: invoice.id,
                            });
                          if (checkout.redirectUrl?.trim()) {
                            window.open(checkout.redirectUrl, "_blank");
                            showToast.success({
                              title: "Redirecting to payment",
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
                          Pay ฿{formatBaht(invoice.amount ?? 0)}
                        </>
                      )}
                    </Button>
                  ) : null}

                  {invoice.invoicePdfUrl?.trim() ? (
                    <Button
                      asChild
                      variant="outline"
                      className="w-full gap-2 sm:min-h-11"
                    >
                      <a
                        href={invoice.invoicePdfUrl}
                        target="_blank"
                        rel="noreferrer"
                      >
                        <Download className="size-4" />
                        Invoice PDF
                      </a>
                    </Button>
                  ) : null}
                </div>
              )}

              {canPay && markInvoicePaidMutation ? (
                <Button
                  type="button"
                  variant="secondary"
                  className="w-full sm:min-h-11"
                  disabled={
                    checkoutInvoiceMutation.isPending ||
                    markInvoicePaidMutation.isPending
                  }
                  title="Confirm payment received (manual, until online pay is enabled)"
                  onClick={async () => {
                    if (!invoice?.id) return;
                    try {
                      await markInvoicePaidMutation.mutateAsync({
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
                  {markInvoicePaidMutation.isPending ? (
                    <>
                      <RefreshCw className="size-4 animate-spin" />
                      Updating…
                    </>
                  ) : (
                    "Done"
                  )}
                </Button>
              ) : null}
            </div>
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
