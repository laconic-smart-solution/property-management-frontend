import { useState } from "react";
import { appHref } from "@customer-app/shared/lib/app-href";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Banknote,
  Calendar,
  Clock,
  Hash,
  MapPin,
  MessageSquare,
  Receipt,
  Timer,
  XCircle,
} from "lucide-react";
import {
  Button,
  cn,
  showToast,
  Skeleton,
} from "@repo/ui";
import { extractApiErrorMessage } from "@repo/booking-reservation";
import type { CustomerBooking } from "@repo/booking-reservation";
import { ConfirmAlertDialog } from "@customer-app/components/ConfirmAlertDialog";
import { exploreUnitRouteId } from "@customer-app/features/booking/lib/booking-explore-unit-id";
import { UnitImageHeroDialog } from "@customer-app/features/explore/components/UnitImageHeroDialog";
import {
  customerStatusLabel,
  formatBookingDateLabel,
  formatCustomerBookingDurationLabel,
  formatSlotHmAmPm,
  formatSlotsRangeAmPm,
  resolveCustomerBookingTimeWindow,
  unitMinimumReservationMinutes,
} from "@customer-app/features/booking/lib/customer-booking-display";
import {
  canCustomerModifyOrCancelBooking,
  customerModifyCancelBlockedReason,
} from "@customer-app/features/booking/lib/booking-detail-actions";
import {
  useExploreSpace,
  useExploreUnitImageStoredKeys,
} from "@customer-app/shared/queries/customer-explore.query";
import {
  useCancelMyCustomerBooking,
  useMyCustomerBooking,
} from "@customer-app/shared/queries/customer-booking.query";
import { BookingQrCard } from "@customer-app/features/booking/components/BookingQrCard";
import { BookingInvoiceSection } from "@customer-app/features/booking/components/BookingInvoiceSection";
import { RequestServiceDialog } from "@customer-app/features/service-request/components/RequestServiceDialog";
import { UnitChatPanel } from "@customer-app/features/messaging/components/UnitChatPanel";
import {
  useCheckoutMyInvoice,
  useMyBookingInvoice,
} from "@customer-app/shared/queries/customer-invoice.query";


function statusBadgeClass(status: CustomerBooking["status"]): string {
  switch (status) {
    case "APPROVED":
      return "bg-amber-50 text-amber-900 ring-amber-200/80";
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

const BOOKING_PROGRESS_STEPS = ["Requested", "Awaiting payment", "Confirmed", "Visit"] as const;

function bookingProgressIndex(
  status: CustomerBooking["status"],
  bookingDate: string,
): number {
  if (status === "PENDING_APPROVAL") return 0;
  if (status === "APPROVED") return 1;
  const today = new Date().toLocaleDateString("en-CA");
  return bookingDate < today ? 3 : 2;
}

function BookingProgress({
  status,
  bookingDate,
}: {
  status: CustomerBooking["status"];
  bookingDate: string;
}) {
  if (status === "CANCELLED" || status === "REJECTED") {
    return (
      <section className="rounded-2xl border border-border bg-card px-5 py-4 text-sm text-muted-foreground shadow-sm">
        {status === "REJECTED"
          ? "This request was not approved."
          : "This booking was cancelled."}
      </section>
    );
  }
  const current = bookingProgressIndex(status, bookingDate);
  return (
    <section
      aria-label="Booking progress"
      className="rounded-2xl border border-border bg-card px-5 py-4 shadow-sm"
    >
      <ol className="grid grid-cols-4 gap-2">
        {BOOKING_PROGRESS_STEPS.map((label, i) => {
          const done = i < current;
          const active = i === current;
          return (
            <li
              key={label}
              aria-current={active ? "step" : undefined}
              className="min-w-0"
            >
              <div
                className={
                  "h-1 rounded-full " + (done || active ? "bg-primary" : "bg-border")
                }
              />
              <p
                className={
                  "mt-2 truncate text-xs font-medium " +
                  (active
                    ? "text-foreground"
                    : done
                      ? "text-primary"
                      : "text-muted-foreground")
                }
              >
                {label}
              </p>
            </li>
          );
        })}
      </ol>
    </section>
  );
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
  const unitImagesQuery = useExploreUnitImageStoredKeys(exploreUnitKey, {
    enabled: exploreEnabled,
  });

  const loading = bookingQuery.isPending;
  const error = bookingQuery.isError
    ? extractApiErrorMessage(bookingQuery.error)
    : null;
  const [cancelOpen, setCancelOpen] = useState(false);
  const [requestServiceOpen, setRequestServiceOpen] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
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
          <Link to={appHref("bookings")}>Back to bookings</Link>
        </Button>
      </div>
    );
  }

  const b = booking;
  const statusLabel = customerStatusLabel(b.status).toUpperCase();
  const statusAllowsManageUI = b.status === "PENDING_APPROVAL";
  const refDisplay = b.booking_reference || b.id;
  const invoice = invoiceQuery.data;
  const canRequestChanges = canCustomerModifyOrCancelBooking({
    status: b.status,
    bookingDate: b.booking_date,
  });
  const manageBlockReason = customerModifyCancelBlockedReason({
    status: b.status,
    bookingDate: b.booking_date,
  });

  const space = spaceQuery.data;
  const unitImageStoredKeys = unitImagesQuery.data ?? [];
  const imagesLoading = unitImagesQuery.isPending;
  const spaceTitle = space?.name?.trim() || `Unit ${b.unit_id}`;
  const slotLengthMinutes =
    space != null
      ? unitMinimumReservationMinutes(space.minimumReservationTimeHours)
      : null;
  const scheduleWindow = resolveCustomerBookingTimeWindow(
    b.slots,
    slotLengthMinutes,
  );
  const scheduleDurationLabel = scheduleWindow
    ? formatCustomerBookingDurationLabel(scheduleWindow.durationMinutes)
    : "";


  return (
    <div className="w-full space-y-6 pb-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button
          asChild
          variant="ghost"
          size="sm"
          className="-ml-2 w-fit gap-1.5 text-muted-foreground hover:text-foreground"
        >
          <Link to={appHref("bookings")}>
            <ArrowLeft className="size-4" />
            Bookings
          </Link>
        </Button>
      </div>

      <div className="min-w-0 space-y-6">
        <BookingProgress status={b.status} bookingDate={b.booking_date} />
        <div className="min-w-0 space-y-6">
          <div className="w-full">
            <UnitImageHeroDialog
              imageStoredKeys={unitImageStoredKeys}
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
          {b.status === "APPROVED" || b.status === "CONFIRMED" ? (
            <Button
              asChild
              size="sm"
              variant={b.status === "APPROVED" ? "default" : "outline"}
              className="shrink-0 gap-1.5"
            >
              <a href="#booking-billing">
                <Receipt className="size-3.5" aria-hidden />
                {b.status === "APPROVED" ? "Pay now" : "Billing"}
              </a>
            </Button>
          ) : null}
        </div>

        <h1 className="mt-4 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          Booking details
        </h1>
        <p className="mt-1.5 text-sm text-muted-foreground">
          Review your reservation, schedule, and total before your visit.
        </p>
        {b.status === "APPROVED" ? (
          <p className="mt-3 rounded-lg border border-amber-200/80 bg-amber-50/80 px-3 py-2 text-xs text-amber-950">
            Payment is required to confirm this booking. If payment is not received within 2 hours, the booking will be cancelled automatically.
          </p>
        ) : null}

        {!statusAllowsManageUI ? (
          <p className="mt-3 text-xs text-muted-foreground">
            This booking can no longer be changed.
          </p>
        ) : manageBlockReason ? (
          <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
            {manageBlockReason}
          </p>
        ) : null}

        {bookingNumericId ? (
          <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
            <Button
              type="button"
              variant="outline"
              className="w-full sm:w-auto"
              onClick={() => setRequestServiceOpen(true)}
            >
              Request a service
            </Button>
          </div>
        ) : null}

        {statusAllowsManageUI ? (
          <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
            {canRequestChanges ? (
              <Button asChild variant="outline" className="w-full sm:w-auto">
                <Link to={appHref(`bookings/${b.id}/modify`)}>
                  Modify booking
                </Link>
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

        <div className="mt-5 overflow-hidden rounded-xl border border-border bg-muted/25">
          <p className="border-b border-border bg-muted/40 px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Schedule
          </p>
          <div className="grid gap-0 sm:grid-cols-2 sm:divide-x sm:divide-border">
            <div className="flex items-start gap-3 p-4">
              <Clock className="mt-0.5 size-4 shrink-0 text-primary/80" />
              <div className="min-w-0 flex-1">
                <p className="text-xs font-medium text-muted-foreground">
                  Start booking time
                </p>
                <p className="mt-0.5 text-sm font-semibold tabular-nums text-foreground">
                  {scheduleWindow
                    ? formatSlotHmAmPm(scheduleWindow.startHm)
                    : "—"}
                </p>
                <p className="mt-1 text-[11px] leading-snug text-muted-foreground">
                  When your reservation begins
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3 border-t border-border p-4 sm:border-t-0">
              <Timer className="mt-0.5 size-4 shrink-0 text-primary/80" />
              <div className="min-w-0 flex-1">
                <p className="text-xs font-medium text-muted-foreground">
                  End booking time
                </p>
                <p className="mt-0.5 text-sm font-semibold tabular-nums text-foreground">
                  {scheduleWindow
                    ? formatSlotHmAmPm(scheduleWindow.endHm)
                    : "—"}
                </p>
                <p className="mt-1 text-[11px] leading-snug text-muted-foreground">
                  When the space should be vacated
                </p>
              </div>
            </div>
          </div>
          {scheduleDurationLabel ? (
            <p className="border-t border-border px-4 py-2.5 text-xs text-muted-foreground">
              <span className="font-medium text-foreground">Total duration:</span>{" "}
              {scheduleDurationLabel}
            </p>
          ) : null}
        </div>

        <div className="mt-5 overflow-hidden rounded-xl">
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
        </div>

        {b.status !== "PENDING_APPROVAL" && b.status !== "CANCELLED" && b.status !== "REJECTED" ? (
          <section id="booking-qr" className="scroll-mt-24">
            <BookingQrCard bookingReference={String(refDisplay)} />
          </section>
        ) : null}

        <section id="booking-billing" className="scroll-mt-24">
          <BookingInvoiceSection
            bookingReferenceDisplay={refDisplay}
            bookingId={b.id}
            invoice={invoice}
            invoiceLoading={invoiceQuery.isPending}
            checkoutInvoiceMutation={checkoutInvoiceMutation}
            variant="section"
          />
        </section>

        {b.organization_id != null ? (
          chatOpen ? (
            <UnitChatPanel
              organizationId={b.organization_id}
              onCollapse={() => setChatOpen(false)}
              onRequestService={() => setRequestServiceOpen(true)}
              className="h-[65vh] min-h-[420px]"
            />
          ) : (
            <section className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <h2 className="text-sm font-semibold text-foreground">
                  Questions about this booking?
                </h2>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Message the property team. The chat opens only when you need it.
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                className="shrink-0 gap-2"
                onClick={() => setChatOpen(true)}
              >
                <MessageSquare className="size-4" aria-hidden />
                Open chat
              </Button>
            </section>
          )
        ) : null}
      </div>

      {bookingNumericId ? (
        <RequestServiceDialog
          open={requestServiceOpen}
          onOpenChange={setRequestServiceOpen}
          sourceType="CUSTOMER_BOOKING"
          sourceId={bookingNumericId}
          unitLabel={space?.name ?? undefined}
        />
      ) : null}

      <ConfirmAlertDialog
        open={cancelOpen}
        onOpenChange={setCancelOpen}
        title="Cancel this booking?"
        description={`This will cancel your reservation for unit ${b.unit_id} on ${formatBookingDateLabel(
          b.booking_date,
        )} (${
          scheduleWindow
            ? `${formatSlotHmAmPm(scheduleWindow.startHm)} – ${formatSlotHmAmPm(scheduleWindow.endHm)}`
            : formatSlotsRangeAmPm(b.slots) || "selected times"
        }). This cannot be undone.`}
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