import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Banknote,
  Calendar,
  Clock,
  Hash,
  MapPin,
  XCircle,
} from "lucide-react";
import {
  Button,
  cn,
  Popover,
  PopoverContent,
  PopoverTrigger,
  showToast,
  Skeleton,
} from "@repo/ui";
import { extractApiErrorMessage } from "@repo/booking-reservation";
import type { CustomerBooking } from "@repo/booking-reservation";
import { ConfirmAlertDialog } from "@customer-app/components/ConfirmAlertDialog";
import { UnitImageHeroDialog } from "@customer-app/features/explore/components/UnitImageHeroDialog";
import {
  customerStatusLabel,
  formatBookingDateLabel,
  formatSlotsRangeAmPm,
} from "@customer-app/features/booking/lib/customer-booking-display";
import {
  canCustomerModifyOrCancelBooking,
  customerModifyCancelBlockedReason,
} from "@customer-app/features/booking/lib/booking-detail-actions";
import {
  useExploreSpace,
  useExploreUnitImageUrls,
} from "@customer-app/shared/queries/customer-explore.query";
import {
  useCancelMyCustomerBooking,
  useMyCustomerBooking,
} from "@customer-app/shared/queries/customer-booking.query";
import { BookingInvoiceSection } from "@customer-app/features/booking/components/BookingInvoiceSection";
import {
  useCheckoutMyInvoice,
  useMarkInvoicePaid,
  useMyBookingInvoice,
} from "@customer-app/shared/queries/customer-invoice.query";
import type { CustomerInvoice } from "@customer-app/shared/types/customer-invoice.types";

function invoicePaymentLinkLabel(
  invoiceLoading: boolean,
  invoice: CustomerInvoice | null | undefined,
): string {
  if (invoiceLoading) return "Payment status";
  if (!invoice) return "Invoice pending";
  switch (invoice.status) {
    case "PAID":
      return "Paid";
    case "CANCELLED":
      return "Cancelled";
    default:
      return "Unpaid";
  }
}

function statusBadgeClass(status: CustomerBooking["status"]): string {
  switch (status) {
    case "CONFIRMED":
      return "bg-emerald-50 text-emerald-900 ring-emerald-200/80";
    case "PENDING_APPROVAL":
      return "bg-amber-50 text-amber-900 ring-amber-200/80";
    case "CANCELLED":
      return "bg-muted text-muted-foreground ring-border";
    case "REJECTED":
      return "bg-destructive/10 text-destructive ring-destructive/20";
    default:
      return "bg-muted text-foreground ring-border";
  }
}

/** Property unit id for explore APIs: prefer API `prtyUnitId`, else numeric `unitId` string. */
function exploreUnitRouteId(booking: CustomerBooking | null): {
  key: string;
  enabled: boolean;
} {
  if (!booking) return { key: "", enabled: false };
  if (booking.prty_unit_id != null) {
    return { key: String(booking.prty_unit_id), enabled: true };
  }
  const u = booking.unit_id?.trim() ?? "";
  if (!u) return { key: "", enabled: false };
  const numericUnitOnly = /^\d+$/.test(u);
  return { key: u, enabled: numericUnitOnly };
}

export function BookingDetailPage() {
  const { bookingId } = useParams();
  const bookingQuery = useMyCustomerBooking(bookingId);
  const booking = bookingQuery.data ?? null;
  const { key: exploreUnitKey, enabled: exploreEnabled } =
    exploreUnitRouteId(booking);

  const spaceQuery = useExploreSpace(exploreUnitKey, {
    enabled: exploreEnabled,
  });
  const unitImagesQuery = useExploreUnitImageUrls(exploreUnitKey, {
    enabled: exploreEnabled,
  });

  const loading = bookingQuery.isPending;
  const error = bookingQuery.isError
    ? extractApiErrorMessage(bookingQuery.error)
    : null;
  const [cancelOpen, setCancelOpen] = useState(false);
  const cancelBookingMutation = useCancelMyCustomerBooking();
  const bookingNumericId = booking?.id ? Number(booking.id) : undefined;
  const resolvedBookingId =
    typeof bookingNumericId === "number" && Number.isFinite(bookingNumericId)
      ? bookingNumericId
      : undefined;
  const invoiceQuery = useMyBookingInvoice(resolvedBookingId);
  const checkoutInvoiceMutation = useCheckoutMyInvoice();
  const markInvoicePaidMutation = useMarkInvoicePaid(resolvedBookingId);

  if (loading) {
    return (
      <div className="space-y-6 pb-8">
        <Skeleton className="h-8 w-32" />
        <div className="h-64 w-full animate-pulse rounded-2xl border border-border bg-muted" />
        <div className="space-y-4 rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6">
          <div className="flex justify-between gap-3">
            <Skeleton className="h-8 w-40" />
            <Skeleton className="h-9 w-28" />
          </div>
          <Skeleton className="h-9 w-3/4 max-w-sm" />
          <Skeleton className="h-4 w-full max-w-md" />
          <div className="flex flex-wrap gap-2">
            <Skeleton className="h-10 w-32" />
            <Skeleton className="h-10 w-28" />
          </div>
          <Skeleton className="h-px w-full" />
          <Skeleton className="h-6 w-48" />
          <Skeleton className="h-40 w-full rounded-xl" />
        </div>
      </div>
    );
  }

  if (error || !booking) {
    return (
      <div className="mx-auto max-w-lg space-y-4 rounded-2xl border border-border bg-card p-8 text-center shadow-sm">
        <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-destructive/10">
          <XCircle className="size-6 text-destructive" />
        </div>
        <div>
          <h1 className="text-lg font-semibold text-foreground">
            Booking unavailable
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            {error ??
              "We could not find this booking. It may have been removed or the link is wrong."}
          </p>
        </div>
        <Button asChild variant="outline" className="w-full sm:w-auto">
          <Link to="/bookings">Back to bookings</Link>
        </Button>
      </div>
    );
  }

  const b = booking;
  const statusLabel = customerStatusLabel(b.status).toUpperCase();
  const statusAllowsManageUI =
    b.status === "PENDING_APPROVAL" || b.status === "CONFIRMED";
  const refDisplay = b.booking_reference || b.id;
  const invoice = invoiceQuery.data;
  const invoicePendingForGate =
    b.status === "CONFIRMED" && invoiceQuery.isPending;
  const invoiceErrorForGate = b.status === "CONFIRMED" && invoiceQuery.isError;
  const canRequestChanges = canCustomerModifyOrCancelBooking({
    status: b.status,
    bookingDate: b.booking_date,
    invoice,
    invoicePending: invoicePendingForGate,
    invoiceError: invoiceErrorForGate,
  });
  const manageBlockReason = customerModifyCancelBlockedReason({
    status: b.status,
    bookingDate: b.booking_date,
    invoice,
    invoicePending: invoicePendingForGate,
    invoiceError: invoiceErrorForGate,
  });

  const space = spaceQuery.data;
  const unitImageUrls = unitImagesQuery.data ?? [];
  const imagesLoading = unitImagesQuery.isPending;
  const spaceTitle = space?.name?.trim() || `Unit ${b.unit_id}`;

  return (
    <div className="mx-auto space-y-6 pb-8">
      <Button
        asChild
        variant="ghost"
        size="sm"
        className="-ml-2 w-fit gap-1.5 text-muted-foreground hover:text-foreground"
      >
        <Link to="/bookings">
          <ArrowLeft className="size-4" />
          Bookings
        </Link>
      </Button>

      <div className="overflow-hidden rounded-2xl border border-border shadow-sm">
        <UnitImageHeroDialog
          imageUrls={unitImageUrls}
          spaceTitle={spaceTitle}
          isLoading={imagesLoading}
          variant="gallery"
        />
      </div>

      <div className="rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6 md:p-8">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2 gap-y-2">
            <span
              className={cn(
                "inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold tracking-wide ring-1",
                statusBadgeClass(b.status),
              )}
            >
              {statusLabel}
            </span>
            <span className="flex min-w-0 items-center gap-1.5 text-sm text-muted-foreground">
              <Hash className="size-3.5 shrink-0 opacity-70" />
              <span className="truncate font-mono text-xs sm:text-sm">
                {refDisplay}
              </span>
            </span>
          </div>
          {b.status === "CONFIRMED" ? (
            <Popover>
              <PopoverTrigger asChild>
                <button
                  type="button"
                  className={cn(
                    "shrink-0 border-0 bg-transparent p-0 text-sm font-medium text-primary underline decoration-primary/70 underline-offset-4 transition-colors",
                    "hover:text-primary/90 hover:decoration-primary",
                    "focus-visible:rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
                  )}
                >
                  {invoicePaymentLinkLabel(invoiceQuery.isPending, invoice)}
                </button>
              </PopoverTrigger>
              <PopoverContent
                align="end"
                className="w-[min(calc(100vw-1.5rem),22rem)] p-4"
              >
                <BookingInvoiceSection
                  bookingReferenceDisplay={refDisplay}
                  bookingId={b.id}
                  invoice={invoice}
                  invoiceLoading={invoiceQuery.isPending}
                  checkoutInvoiceMutation={checkoutInvoiceMutation}
                  markInvoicePaidMutation={markInvoicePaidMutation}
                  variant="popover"
                />
              </PopoverContent>
            </Popover>
          ) : null}
        </div>

        <h1 className="mt-4 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          Booking details
        </h1>
        <p className="mt-1.5 text-sm text-muted-foreground">
          Review your reservation, schedule, and total before your visit.
        </p>

        {!statusAllowsManageUI ? (
          <p className="mt-3 text-xs text-muted-foreground">
            This booking can no longer be changed.
          </p>
        ) : manageBlockReason ? (
          <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
            {manageBlockReason}
          </p>
        ) : null}

        {statusAllowsManageUI ? (
          <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
            {canRequestChanges ? (
              <Button asChild variant="outline" className="w-full sm:w-auto">
                <Link to={`/bookings/${b.id}/modify`}>Modify booking</Link>
              </Button>
            ) : (
              <Button
                type="button"
                variant="outline"
                className="w-full sm:w-auto"
                disabled
                title={manageBlockReason ?? "Modify unavailable"}
              >
                Modify booking
              </Button>
            )}
            <Button
              type="button"
              variant="outline"
              className="w-full border-destructive/30 text-destructive hover:bg-destructive/10 hover:text-destructive sm:w-auto"
              disabled={!canRequestChanges}
              title={
                canRequestChanges
                  ? "Cancel booking"
                  : (manageBlockReason ?? "Cancel unavailable")
              }
              onClick={() => setCancelOpen(true)}
            >
              Cancel booking
            </Button>
          </div>
        ) : null}

        <div className="my-6 h-px w-full bg-border" />

        <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
          Space
        </p>
        <p className="mt-1 text-xl font-semibold text-foreground">
          {spaceTitle}
        </p>
        {space ? (
          <p className="mt-1 flex items-start gap-1.5 text-sm text-muted-foreground">
            <MapPin className="mt-0.5 size-3.5 shrink-0" />
            <span>
              {space.projectName} · {space.buildingName} · {space.floorLabel}
            </span>
          </p>
        ) : null}

        <div className="mt-5  overflow-hidden rounded-xl">
          <div className="flex items-start gap-3  py-3 ">
            <Clock className="mt-0.5 size-4 shrink-0 text-primary/80" />
            <div className="min-w-0 flex-1">
              <p className="text-xs font-medium text-muted-foreground">Time</p>
              <p className="mt-0.5 text-sm font-semibold text-foreground">
                {b.slots.length > 0 ? formatSlotsRangeAmPm(b.slots) : "—"}
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3  py-3 ">
            <Calendar className="mt-0.5 size-4 shrink-0 text-primary/80" />
            <div className="min-w-0 flex-1">
              <p className="text-xs font-medium text-muted-foreground">Date</p>
              <p className="mt-0.5 text-sm font-semibold text-foreground">
                {formatBookingDateLabel(b.booking_date)}
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Local date for your booking
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3  py-3 ">
            <Banknote className="mt-0.5 size-4 shrink-0 text-primary/80" />
            <div className="min-w-0 flex-1">
              <p className="text-xs font-medium text-muted-foreground">Total</p>
              <p className="mt-0.5 text-sm font-semibold tabular-nums text-foreground">
                ฿
                {b.total_price.toLocaleString(undefined, {
                  minimumFractionDigits: 0,
                  maximumFractionDigits: 2,
                })}
                <span className="ml-1.5 text-xs font-normal text-muted-foreground">
                  {b.currency_code}
                </span>
              </p>
            </div>
          </div>
        </div>

        {b.need_approval ? (
          <p className="mt-4 rounded-lg border border-amber-200/80 bg-amber-50/80 px-3 py-2 text-xs text-amber-950">
            This booking may require manager approval before it is confirmed.
          </p>
        ) : null}
      </div>

      <ConfirmAlertDialog
        open={cancelOpen}
        onOpenChange={setCancelOpen}
        title="Cancel this booking?"
        description={`This will cancel your reservation for unit ${b.unit_id} on ${formatBookingDateLabel(
          b.booking_date,
        )} (${formatSlotsRangeAmPm(b.slots) || "selected times"}). This cannot be undone.`}
        confirmLabel="Yes, cancel"
        cancelLabel="Keep booking"
        destructive
        pending={cancelBookingMutation.isPending}
        onConfirm={async () => {
          try {
            const updated = await cancelBookingMutation.mutateAsync({
              bookingId: b.id,
            });
            if (!updated) {
              throw new Error("Empty response");
            }
            showToast.success({ title: "Booking cancelled" });
          } catch (e: unknown) {
            showToast.error({
              title: "Could not cancel booking",
              description: extractApiErrorMessage(e),
            });
            throw e;
          }
        }}
      />
    </div>
  );
}
