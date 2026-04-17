import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Banknote,
  Calendar,
  Clock,
  Hash,
  Pencil,
  XCircle,
} from "lucide-react";
import { Button, cn, showToast, Skeleton } from "@repo/ui";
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
  useMyBookingInvoice,
} from "@customer-app/shared/queries/customer-invoice.query";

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

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-48" />
        <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
          <Skeleton className="h-40 w-full rounded-none md:h-48" />
          <div className="space-y-4 p-5">
            <Skeleton className="h-6 w-2/3" />
            <Skeleton className="h-4 w-1/2" />
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Skeleton className="h-28 rounded-2xl" />
          <Skeleton className="h-28 rounded-2xl" />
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
    <div className="mx-auto  space-y-6 pb-8">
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

      <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
        <div className="border-b border-border bg-muted/20 px-5 py-5 sm:px-8 sm:py-6">
          <div className="flex items-start justify-between gap-3">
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
            {statusAllowsManageUI ? (
              <div className="flex shrink-0 items-center gap-1.5">
                {canRequestChanges ? (
                  <Button
                    asChild
                    variant="outline"
                    size="icon"
                    className="size-9 shrink-0"
                    title="Modify booking"
                  >
                    <Link
                      to={`/bookings/${b.id}/modify`}
                      aria-label="Modify booking"
                    >
                      <Pencil className="size-4" />
                    </Link>
                  </Button>
                ) : (
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    className="size-9 shrink-0"
                    disabled
                    title={manageBlockReason ?? "Modify unavailable"}
                    aria-label="Modify booking"
                  >
                    <Pencil className="size-4" />
                  </Button>
                )}
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  className="size-9 shrink-0 text-destructive hover:bg-destructive/10 hover:text-destructive"
                  disabled={!canRequestChanges}
                  title={
                    canRequestChanges
                      ? "Cancel booking"
                      : (manageBlockReason ?? "Cancel unavailable")
                  }
                  aria-label="Cancel booking"
                  onClick={() => setCancelOpen(true)}
                >
                  <XCircle className="size-4" />
                </Button>
              </div>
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
        </div>

        <div className="grid gap-0 md:grid-cols-[minmax(0,260px)_1fr] md:items-stretch">
          <div className="border-b border-border bg-muted/20 p-4 sm:p-5 md:border-b-0 md:border-r">
            <div className="overflow-hidden rounded-xl border border-border bg-background">
              <UnitImageHeroDialog
                imageUrls={unitImageUrls}
                spaceTitle={spaceTitle}
                isLoading={imagesLoading}
                wrapperClassName="group relative block w-full overflow-hidden rounded-xl"
                previewImgClassName="aspect-5/4 w-full object-cover transition-transform duration-200 group-hover:scale-[1.01]"
                skeletonClassName="aspect-5/4 min-h-48 w-full rounded-none border-0"
                className="rounded-none border-0"
              />
            </div>
          </div>
          <div className="flex flex-col justify-center p-4 sm:p-6 md:p-8">
            <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Space
            </p>
            <p className="mt-1 text-xl font-semibold text-foreground">
              {spaceTitle}
            </p>
            {space ? (
              <p className="mt-1 text-sm text-muted-foreground">
                {space.projectName} · {space.buildingName} · {space.floorLabel}
              </p>
            ) : null}
            <div className="mt-4 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
              <Clock className="size-4 shrink-0 text-primary/80" />
              <span>
                {b.slots.length > 0 ? (
                  <span className="font-medium text-foreground">
                    {formatSlotsRangeAmPm(b.slots)}
                  </span>
                ) : (
                  "—"
                )}
              </span>
            </div>
            {b.need_approval ? (
              <p className="mt-4 rounded-lg border border-amber-200/80 bg-amber-50/80 px-3 py-2 text-xs text-amber-950">
                This booking may require manager approval before it is
                confirmed.
              </p>
            ) : null}
          </div>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 sm:gap-4">
        <section className="rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-5">
          <div className="flex items-center gap-2.5">
            <span className="flex size-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Calendar className="size-4" />
            </span>
            <h2 className="text-sm font-semibold text-foreground">Schedule</h2>
          </div>
          <p className="mt-4 text-lg font-medium text-foreground">
            {formatBookingDateLabel(b.booking_date)}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Local date for your booking
          </p>
        </section>
        <section className="rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-5">
          <div className="flex items-center gap-2.5">
            <span className="flex size-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Banknote className="size-4" />
            </span>
            <h2 className="text-sm font-semibold text-foreground">Pricing</h2>
          </div>
          <p className="mt-4 text-lg font-medium tabular-nums text-foreground">
            ฿
            {b.total_price.toLocaleString(undefined, {
              minimumFractionDigits: 0,
              maximumFractionDigits: 2,
            })}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Total · {b.currency_code}
          </p>
        </section>
      </div>

      {b.status === "CONFIRMED" ? (
        <BookingInvoiceSection
          bookingReferenceDisplay={refDisplay}
          invoice={invoice}
          invoiceLoading={invoiceQuery.isPending}
          checkoutInvoiceMutation={checkoutInvoiceMutation}
        />
      ) : null}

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
