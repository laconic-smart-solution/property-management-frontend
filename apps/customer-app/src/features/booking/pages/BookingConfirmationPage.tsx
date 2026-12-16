import { Calendar, Check, Clock, Copy, Hash, MapPin, Timer } from "lucide-react";
import { appHref } from "@customer-app/shared/lib/app-href";
import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { BookingQrCard } from "@customer-app/features/booking/components/BookingQrCard";
import { Button, cn } from "@repo/ui";
import { extractApiErrorMessage } from "@repo/booking-reservation";
import {
  customerStatusLabel,
  formatBookingDateLabel,
  formatCustomerBookingDurationLabel,
  formatSlotHmAmPm,
  resolveCustomerBookingTimeWindow,
  unitMinimumReservationMinutes,
} from "@customer-app/features/booking/lib/customer-booking-display";
import { exploreUnitRouteId } from "@customer-app/features/booking/lib/booking-explore-unit-id";
import { useExploreSpace } from "@customer-app/shared/queries/customer-explore.query";
import { useMyCustomerBooking } from "@customer-app/shared/queries/customer-booking.query";


function statusBadgeClass(confirmed: boolean): string {
  return confirmed
    ? "bg-emerald-500/15 text-emerald-800 ring-emerald-500/25 dark:text-emerald-300"
    : "bg-orange-500/15 text-orange-800 ring-orange-500/25 dark:text-orange-300";
}

export function BookingConfirmationPage() {
  const { bookingId } = useParams();
  const bookingQuery = useMyCustomerBooking(bookingId);
  const booking = bookingQuery.data ?? null;
  const { key: exploreUnitKey, enabled: exploreEnabled } = exploreUnitRouteId(booking);
  const spaceQuery = useExploreSpace(exploreUnitKey, { enabled: exploreEnabled });
  const space = spaceQuery.data ?? null;
  const loading = bookingQuery.isPending;
  const error = bookingQuery.isError
    ? extractApiErrorMessage(bookingQuery.error)
    : null;

  const [copied, setCopied] = useState(false);

  if (loading) {
    return (
      <div className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center px-4">
        <div className="size-12 animate-pulse rounded-full bg-muted" />
        <div className="mt-6 h-5 w-48 animate-pulse rounded bg-muted" />
        <div className="mt-3 h-3 w-32 animate-pulse rounded bg-muted/70" />
      </div>
    );
  }

  if (!booking) {
    return (
      <div className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center px-4 text-center">
        <div className="flex size-14 items-center justify-center rounded-full bg-muted">
          <Hash className="size-6 text-muted-foreground" />
        </div>
        <h2 className="mt-4 text-base font-semibold text-foreground">
          Booking not found
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          {error ?? "We couldn't load this booking."}
        </p>
        <Button asChild className="mt-6">
          <Link to={appHref("bookings")}>Go to my bookings</Link>
        </Button>
      </div>
    );
  }

  const ref = booking.booking_reference || booking.id;
  const awaitingManagerApproval = booking.status === "PENDING_APPROVAL";
  const isApproved = booking.status === "APPROVED";
  const isConfirmed = booking.status === "CONFIRMED";
  /** Orange hero / accent until booking is confirmed (payment may still be due). */
  const needsActionOrPayment = awaitingManagerApproval || isApproved;
  const statusLabel = customerStatusLabel(booking.status);

  const scheduleWindow = resolveCustomerBookingTimeWindow(
    booking.slots,
    space != null
      ? unitMinimumReservationMinutes(space.minimumReservationTimeHours)
      : null,
  );
  const scheduleDurationLabel = scheduleWindow
    ? formatCustomerBookingDurationLabel(scheduleWindow.durationMinutes)
    : "";

  const heroTitle = awaitingManagerApproval
    ? "Booking submitted"
    : isApproved
      ? "Booking approved"
      : isConfirmed
        ? "You're all set!"
        : "Booking update";

  const heroSubtitle = awaitingManagerApproval
    ? "Waiting for property management to approve your booking. We'll notify you soon."
    : isApproved
      ? "Your booking is approved. Open your booking to pay if an invoice is available. If payment is not made within 2 hours, this booking may be cancelled automatically."
      : isConfirmed
        ? "Your space is reserved. See you there!"
        : "See your bookings list for the latest status.";

  const footerTip = awaitingManagerApproval
    ? "You'll receive a notification once your booking is approved."
    : isApproved
      ? "View my bookings for your invoice, payment link, and full schedule."
      : isConfirmed
        ? "A confirmation has been sent to your inbox."
        : "Open your bookings list for the latest status.";

  const copyReference = async () => {
    await navigator.clipboard.writeText(String(ref));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="mx-auto max-w-md px-4 py-8 sm:py-12">
      {/* Hero status section */}
      <div className="flex flex-col items-center text-center">
        <div className="relative">
          <div
            className={cn(
              "absolute inset-0 animate-ping rounded-full opacity-20",
              needsActionOrPayment ? "bg-orange-400" : "bg-primary",
            )}
            style={{ animationDuration: "2s", animationIterationCount: "2" }}
          />

          <div
            className={cn(
              "relative flex size-20 items-center justify-center rounded-full",
              needsActionOrPayment
                ? "bg-gradient-to-br from-orange-100 to-orange-50 dark:from-orange-950/50 dark:to-orange-900/30"
                : "bg-brass-soft",
            )}
          >
            <div
              className={cn(
                "flex size-14 items-center justify-center rounded-full",
                needsActionOrPayment ? "bg-orange-500" : "bg-primary",
              )}
            >
              {awaitingManagerApproval ? (
                <Clock className="size-7 text-white" strokeWidth={2.5} />
              ) : (
                <Check className="size-8 text-white" strokeWidth={3} />
              )}
            </div>
          </div>
        </div>

        <h1 className="mt-6 text-2xl font-bold tracking-tight text-foreground">
          {heroTitle}
        </h1>
        <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted-foreground">
          {heroSubtitle}
        </p>

        <button
          type="button"
          onClick={() => void copyReference()}
          className="mt-5 inline-flex items-center gap-2 rounded-full border border-border bg-card px-3.5 py-1.5 text-xs font-medium text-muted-foreground transition-all hover:border-primary/30 hover:bg-accent active:scale-95"
        >
          <Hash className="size-3 text-muted-foreground" />
          <span className="font-mono text-foreground">{ref}</span>
          <span className="h-3 w-px bg-border" />
          {copied ? (
            <span className="flex items-center gap-1 text-brass-ink">
              <Check className="size-3" />
              Copied
            </span>
          ) : (
            <span className="flex items-center gap-1 text-muted-foreground">
              <Copy className="size-3" />
              Copy
            </span>
          )}
        </button>
      </div>

      {/* Booking details card */}
      <div className="mt-8 overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
        <div
          className={cn(
            "h-1 w-full",
            needsActionOrPayment ? "bg-orange-400" : "bg-primary",
          )}
        />

        <div className="space-y-4 p-5">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
              Booking details
            </span>
            <span
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[10px] font-medium ring-1 ring-inset",
                statusBadgeClass(isConfirmed),
              )}
            >
              <span
                className={cn(
                  "size-1.5 rounded-full",
                  isConfirmed ? "bg-emerald-500" : "bg-orange-500",
                )}
              />
              {statusLabel}
            </span>
          </div>

          <div className="space-y-3">
            <div className="flex items-start gap-3">
              <div className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted">
                <MapPin className="size-4 text-muted-foreground" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[11px] text-muted-foreground">Unit</p>
                <p className="mt-0.5 text-sm font-semibold text-foreground">
                  {space?.name?.trim() || `Unit ${booking.unit_id}`}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted">
                <Calendar className="size-4 text-muted-foreground" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[11px] text-muted-foreground">Date</p>
                <p className="mt-0.5 text-sm font-semibold text-foreground">
                  {formatBookingDateLabel(booking.booking_date)}
                </p>
              </div>
            </div>

            <div className="overflow-hidden rounded-xl border border-border bg-muted/25">
              <div className="grid gap-0 sm:grid-cols-2 sm:divide-x sm:divide-border">
                <div className="flex items-start gap-2.5 p-3">
                  <Clock className="mt-0.5 size-4 shrink-0 text-primary/80" />
                  <div className="min-w-0 flex-1">
                    <p className="text-[11px] text-muted-foreground">Start booking time</p>
                    <p className="mt-0.5 text-sm font-semibold tabular-nums text-foreground">
                      {scheduleWindow ? formatSlotHmAmPm(scheduleWindow.startHm) : "—"}
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-2.5 border-t border-border p-3 sm:border-t-0">
                  <Timer className="mt-0.5 size-4 shrink-0 text-primary/80" />
                  <div className="min-w-0 flex-1">
                    <p className="text-[11px] text-muted-foreground">End booking time</p>
                    <p className="mt-0.5 text-sm font-semibold tabular-nums text-foreground">
                      {scheduleWindow ? formatSlotHmAmPm(scheduleWindow.endHm) : "—"}
                    </p>
                  </div>
                </div>
              </div>
              {scheduleDurationLabel ? (
                <p className="border-t border-border px-3 py-2 text-[11px] text-muted-foreground">
                  <span className="font-medium text-foreground">Total duration:</span>{" "}
                  {scheduleDurationLabel}
                </p>
              ) : null}
            </div>
          </div>

          <div className="mt-5 flex items-baseline justify-between border-t border-dashed border-border pt-4">
            <span className="text-xs text-muted-foreground">Total amount</span>
            <div className="text-right">
              <span className="text-xl font-bold text-foreground">
                ฿{booking.total_price.toLocaleString()}
              </span>
              <span className="ml-1.5 text-[11px] font-medium text-muted-foreground">
                {booking.currency_code}
              </span>
            </div>
          </div>
        </div>
      </div>

      {!awaitingManagerApproval && booking.status !== "CANCELLED" && booking.status !== "REJECTED" ? (
        <div className="mt-6">
          <BookingQrCard
            bookingReference={String(ref)}
            unitName={space?.name?.trim() || null}
            dateLabel={formatBookingDateLabel(booking.booking_date)}
          />
        </div>
      ) : null}

      <div className="mt-6 space-y-2">
        <Button
          asChild
          className="h-11 w-full bg-primary text-primary-foreground hover:bg-primary/90"
        >
          <Link to={appHref("bookings")}>View my bookings</Link>
        </Button>
        <Button asChild variant="outline" className="h-11 w-full">
          <Link to={appHref("explore/floor-plan")}>Book another space</Link>
        </Button>
      </div>

      <p className="mt-6 text-center text-[11px] text-muted-foreground">{footerTip}</p>
    </div>
  );
}
