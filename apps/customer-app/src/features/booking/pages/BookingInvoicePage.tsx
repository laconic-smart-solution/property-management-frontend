import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Download,
  ExternalLink,
  FileText,
  Receipt,
  RefreshCw,
} from "lucide-react";
import { Button, cn, showToast, Skeleton, Textarea } from "@repo/ui";
import { extractApiErrorMessage } from "@repo/booking-reservation";
import {
  useCheckoutMyInvoice,
  useSubmitManualPaymentProofMutation,
  useTaxInvoiceImageNotes,
  useBookingInvoicePageData,
} from "@customer-app/shared/queries/customer-invoice.query";
import { useMyCustomerBooking } from "@customer-app/shared/queries/customer-booking.query";
import {
  canCustomerPayInvoiceOnline,
  canCustomerSubmitManualPaymentProof,
  type CustomerInvoiceStatus,
  isCustomerTaxInvoicePaid,
  isCustomerTaxInvoicePendingReview,
} from "@customer-app/shared/types/customer-invoice.types";

function formatBaht(amount: number): string {
  return amount.toLocaleString(undefined, {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });
}

function statusBadgeClass(status: CustomerInvoiceStatus): string {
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

function statusLabel(status: CustomerInvoiceStatus): string {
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

export function BookingInvoicePage() {
  const { bookingId: bookingIdParam } = useParams();
  const bookingQuery = useMyCustomerBooking(bookingIdParam);
  const booking = bookingQuery.data ?? null;
  const bookingNumericId = booking?.id ? Number(booking.id) : undefined;
  const resolvedBookingId =
    typeof bookingNumericId === "number" && Number.isFinite(bookingNumericId)
      ? bookingNumericId
      : undefined;

  const pageDataQuery = useBookingInvoicePageData(resolvedBookingId);
  const pageData = pageDataQuery.data;
  const taxInvoiceId = pageData?.id;
  const imageNotesQuery = useTaxInvoiceImageNotes(taxInvoiceId);
  const checkoutMutation = useCheckoutMyInvoice();
  const submitManualMutation = useSubmitManualPaymentProofMutation(
    resolvedBookingId,
  );
  const [manualOpen, setManualOpen] = useState(false);
  const [proofNote, setProofNote] = useState("");
  const [proofFile, setProofFile] = useState<File | null>(null);

  const loading = bookingQuery.isPending || pageDataQuery.isPending;
  const error = bookingQuery.isError
    ? extractApiErrorMessage(bookingQuery.error)
    : null;

  if (loading) {
    return (
      <div className="mx-auto max-w-lg space-y-4 pb-8">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="h-64 w-full rounded-2xl" />
      </div>
    );
  }

  if (error || !booking) {
    return (
      <div className="mx-auto max-w-lg space-y-4 rounded-2xl border border-border bg-card p-8 text-center shadow-sm">
        <h1 className="text-lg font-semibold">Booking not found</h1>
        <p className="text-sm text-muted-foreground">{error}</p>
        <Button asChild variant="outline">
          <Link to="/bookings">Back to bookings</Link>
        </Button>
      </div>
    );
  }

  if (pageDataQuery.isError) {
    return (
      <div className="mx-auto max-w-lg space-y-4 pb-8">
        <Button asChild variant="ghost" size="sm" className="-ml-2 gap-1.5">
          <Link to={`/bookings/${booking.id}`}>
            <ArrowLeft className="size-4" />
            Booking
          </Link>
        </Button>
        <p className="text-sm text-destructive">
          {extractApiErrorMessage(pageDataQuery.error)}
        </p>
      </div>
    );
  }

  if (!pageData) {
    return (
      <div className="mx-auto max-w-lg space-y-4 pb-8">
        <Button asChild variant="ghost" size="sm" className="-ml-2 gap-1.5">
          <Link to={`/bookings/${booking.id}`}>
            <ArrowLeft className="size-4" />
            Booking
          </Link>
        </Button>
        <div className="rounded-2xl border border-dashed border-border bg-muted/30 px-4 py-8 text-center">
          <p className="text-sm font-medium">No tax invoice yet</p>
          <p className="mt-1 text-xs text-muted-foreground">
            An invoice will appear here after it is issued for this booking.
          </p>
        </div>
      </div>
    );
  }

  const s = pageData.status;
  const showOnlinePay = canCustomerPayInvoiceOnline(s, pageData.payniRedirectUrl);
  const showManualForm =
    canCustomerSubmitManualPaymentProof(s) && !isCustomerTaxInvoicePendingReview(s);
  const paid = isCustomerTaxInvoicePaid(s);
  const pendingReview = isCustomerTaxInvoicePendingReview(s);

  return (
    <div className="mx-auto max-w-lg space-y-6 pb-10">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Button asChild variant="ghost" size="sm" className="-ml-2 w-fit gap-1.5">
          <Link to={`/bookings/${booking.id}`}>
            <ArrowLeft className="size-4" />
            Back to booking
          </Link>
        </Button>
      </div>

      <div className="rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6">
        <div className="flex items-start gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <Receipt className="size-5" />
          </span>
          <div className="min-w-0 flex-1">
            <h1 className="text-lg font-semibold leading-tight">Tax invoice</h1>
            <p className="mt-0.5 text-sm text-muted-foreground">
              {pageData.sellerDisplayName}
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span
                className={cn(
                  "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1",
                  statusBadgeClass(s),
                )}
              >
                {statusLabel(s)}
              </span>
            </div>
          </div>
        </div>

        <div className="mt-6 space-y-1 border-t border-border pt-6">
          <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
            {paid ? "Amount paid" : "Amount due"}
          </p>
          <p className="text-2xl font-semibold tabular-nums text-foreground">
            ฿{formatBaht(pageData.amount)}
            <span className="ml-1.5 text-sm font-normal text-muted-foreground">
              {pageData.currencyCode}
            </span>
          </p>
        </div>

        <dl className="mt-5 space-y-2.5 text-sm">
          <div className="flex justify-between gap-3">
            <dt className="text-muted-foreground">Invoice no.</dt>
            <dd className="text-right font-mono text-xs font-medium">
              {pageData.invoiceNumber || "—"}
            </dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-muted-foreground">Document date</dt>
            <dd className="text-xs font-medium">
              {formatInvoiceDate(pageData.documentDate)}
            </dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-muted-foreground">Booking ref.</dt>
            <dd className="text-right font-mono text-xs font-medium">
              {pageData.bookingReference}
            </dd>
          </div>
          {paid && pageData.paidAt ? (
            <div className="flex justify-between gap-3">
              <dt className="text-muted-foreground">Paid on</dt>
              <dd className="text-xs font-medium">
                {formatInvoiceDate(pageData.paidAt ?? undefined)}
              </dd>
            </div>
          ) : null}
        </dl>

        {pageData.paymentBlurb.trim() ? (
          <div className="mt-5 rounded-xl border border-border bg-muted/30 p-3 text-sm leading-relaxed text-foreground">
            {pageData.paymentBlurb}
          </div>
        ) : null}

        {!paid && showOnlinePay ? (
          <div className="mt-6 space-y-2 border-t border-border pt-6">
            <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Pay online
            </p>
            <Button
              type="button"
              className="w-full gap-2 min-h-11"
              disabled={
                checkoutMutation.isPending || submitManualMutation.isPending
              }
              onClick={async () => {
                if (!pageData.id) return;
                try {
                  const checkout = await checkoutMutation.mutateAsync({
                    invoiceId: pageData.id,
                  });
                  if (checkout.redirectUrl?.trim()) {
                    window.open(checkout.redirectUrl, "_blank");
                    showToast.success({ title: "Redirecting to payment" });
                  }
                } catch (err: unknown) {
                  showToast.error({
                    title: "Could not start payment",
                    description: extractApiErrorMessage(err),
                  });
                }
              }}
            >
              {checkoutMutation.isPending ? (
                <>
                  <RefreshCw className="size-4 animate-spin" />
                  Processing…
                </>
              ) : (
                <>
                  <ExternalLink className="size-4" />
                  Pay ฿{formatBaht(pageData.amount)}
                </>
              )}
            </Button>
            <p className="text-xs text-muted-foreground">
              You will complete payment in a secure window. Return here to see
              your updated status.
            </p>
          </div>
        ) : !paid && !pendingReview && !showOnlinePay ? (
          <p className="mt-6 text-sm text-muted-foreground">
            Online payment is not available for this invoice yet. If you already
            paid, contact support.
          </p>
        ) : null}

        {!paid && showManualForm ? (
          <div className="mt-4 rounded-xl border border-border">
            <button
              type="button"
              className="flex w-full items-center justify-between gap-2 px-3 py-2.5 text-left text-sm font-medium text-foreground"
              onClick={() => setManualOpen((o) => !o)}
            >
              Pay by bank transfer
              <span className="text-xs font-normal text-muted-foreground">
                {manualOpen ? "Hide" : "Show"}
              </span>
            </button>
            {manualOpen ? (
              <div className="space-y-3 border-t border-border px-3 py-3">
                <p className="text-xs text-muted-foreground">
                  Upload a transfer slip and/or add a note. Your invoice will be
                  marked for review.
                </p>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-foreground" htmlFor="proof-file">
                    Transfer slip (image)
                  </label>
                  <input
                    id="proof-file"
                    type="file"
                    accept="image/*"
                    className="block w-full text-sm"
                    onChange={(e) => {
                      setProofFile(e.target.files?.[0] ?? null);
                    }}
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-foreground" htmlFor="proof-note">
                    Note
                  </label>
                  <Textarea
                    id="proof-note"
                    rows={3}
                    value={proofNote}
                    onChange={(e) => setProofNote(e.target.value)}
                    placeholder="e.g. transfer date, reference, amount"
                  />
                </div>
                <Button
                  type="button"
                  className="w-full"
                  variant="secondary"
                  disabled={submitManualMutation.isPending || checkoutMutation.isPending}
                  onClick={async () => {
                    if (!pageData.id) return;
                    try {
                      await submitManualMutation.mutateAsync({
                        taxInvoiceId: pageData.id,
                        file: proofFile,
                        note: proofNote,
                      });
                      setProofFile(null);
                      setProofNote("");
                      showToast.success({
                        title: "Payment proof sent",
                        description: "We will update your invoice after review.",
                      });
                    } catch (err: unknown) {
                      showToast.error({
                        title: "Could not submit",
                        description: extractApiErrorMessage(err),
                      });
                    }
                  }}
                >
                  {submitManualMutation.isPending ? (
                    <>
                      <RefreshCw className="size-4 animate-spin" />
                      Submitting…
                    </>
                  ) : (
                    "Submit payment proof"
                  )}
                </Button>
              </div>
            ) : null}
          </div>
        ) : null}

        {pendingReview ? (
          <p className="mt-5 text-sm text-muted-foreground">
            We have received your payment details and are reviewing your invoice.
          </p>
        ) : null}

        {imageNotesQuery.data && imageNotesQuery.data.length > 0 ? (
          <div className="mt-6 border-t border-border pt-6">
            <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Your payment proof
            </p>
            <ul className="mt-3 space-y-3">
              {imageNotesQuery.data.map((row) => (
                <li
                  key={row.id}
                  className="overflow-hidden rounded-lg border border-border bg-muted/20"
                >
                  {row.imageUrl?.trim() ? (
                    <a
                      href={row.imageUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="block bg-muted/40"
                    >
                      <img
                        src={row.imageUrl}
                        alt=""
                        className="max-h-48 w-full object-contain"
                      />
                    </a>
                  ) : null}
                  {row.note ? (
                    <p className="p-2 text-xs text-foreground whitespace-pre-wrap">
                      {row.note}
                    </p>
                  ) : null}
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </div>

      {paid && booking.id ? (
        <div className="flex flex-col gap-2 sm:flex-row">
          <Button asChild variant="outline" className="w-full gap-2 sm:flex-1">
            <Link to={`/bookings/${booking.id}/receipt`}>
              <FileText className="size-4" />
              View receipt
            </Link>
          </Button>
        </div>
      ) : null}
      {pageData.invoicePdfUrl?.trim() ? (
        <Button asChild variant="outline" className="w-full gap-2">
          <a href={pageData.invoicePdfUrl} target="_blank" rel="noreferrer">
            <Download className="size-4" />
            Download invoice PDF
          </a>
        </Button>
      ) : null}
    </div>
  );
}
