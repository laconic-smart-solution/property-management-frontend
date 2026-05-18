import { Calendar, Check, Clock, Copy, Hash, MapPin, Timer } from "lucide-react";
import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Button } from "@repo/ui";
import { extractApiErrorMessage } from "@repo/booking-reservation";
import {
  customerStatusLabel,
  formatBookingDateLabel,
  formatCustomerBookingDurationLabel,
  formatSlotHmAmPm,
  resolveCustomerBookingTimeWindow,
} from "@customer-app/features/booking/lib/customer-booking-display";
import { useMyCustomerBooking } from "@customer-app/shared/queries/customer-booking.query";
import { useCustomerOrganization } from "@customer-app/shared/context/CustomerOrganizationContext";

export function BookingConfirmationPage() {
  const { orgHref } = useCustomerOrganization();
  const { bookingId } = useParams();
  const bookingQuery = useMyCustomerBooking(bookingId);
  const booking = bookingQuery.data ?? null;
  const loading = bookingQuery.isPending;
  const error = bookingQuery.isError
    ? extractApiErrorMessage(bookingQuery.error)
    : null;

  const [copied, setCopied] = useState(false);

  if (loading) {
    return (
      <div className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center px-4">
        <div className="size-12 animate-pulse rounded-full bg-stone-200" />
        <div className="mt-6 h-5 w-48 animate-pulse rounded bg-stone-200" />
        <div className="mt-3 h-3 w-32 animate-pulse rounded bg-stone-100" />
      </div>
    );
  }

  if (!booking) {
    return (
      <div className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center px-4 text-center">
        <div className="flex size-14 items-center justify-center rounded-full bg-stone-100">
          <Hash className="size-6 text-stone-400" />
        </div>
        <h2 className="mt-4 text-base font-semibold text-stone-900">
          Booking not found
        </h2>
        <p className="mt-1 text-sm text-stone-500">
          {error ?? "We couldn't load this booking."}
        </p>
        <Button asChild className="mt-6">
          <Link to={orgHref("bookings")}>Go to my bookings</Link>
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

  const scheduleWindow = resolveCustomerBookingTimeWindow(booking.slots, null);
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
        {/* Animated icon */}
        <div className="relative">
          {/* Outer ring animation */}
          <div
            className={`absolute inset-0 animate-ping rounded-full opacity-20 ${
              needsActionOrPayment ? "bg-orange-400" : "bg-[#E7AE59]"
            }`}
            style={{ animationDuration: "2s", animationIterationCount: "2" }}
          />

          {/* Icon circle */}
          <div
            className={`relative flex size-20 items-center justify-center rounded-full ${
              needsActionOrPayment
                ? "bg-gradient-to-br from-orange-100 to-orange-50"
                : "bg-gradient-to-br from-[#FDF6EB] to-[#FAE8C8]"
            }`}
          >
            <div
              className={`flex size-14 items-center justify-center rounded-full ${
                needsActionOrPayment ? "bg-orange-500" : "bg-[#E7AE59]"
              }`}
            >
              {awaitingManagerApproval ? (
                <Clock className="size-7 text-white" strokeWidth={2.5} />
              ) : (
                <Check className="size-8 text-white" strokeWidth={3} />
              )}
            </div>
          </div>
        </div>

        {/* Title & message */}
        <h1 className="mt-6 text-2xl font-bold tracking-tight text-stone-900">
          {heroTitle}
        </h1>
        <p className="mt-2 max-w-sm text-sm leading-relaxed text-stone-500">
          {heroSubtitle}
        </p>

        {/* Reference number — clickable to copy */}
        <button
          onClick={copyReference}
          className="mt-5 inline-flex items-center gap-2 rounded-full border border-stone-200 bg-white px-3.5 py-1.5 text-xs font-medium text-stone-600 transition-all hover:border-stone-300 hover:bg-stone-50 active:scale-95"
        >
          <Hash className="size-3 text-stone-400" />
          <span className="font-mono">{ref}</span>
          <span className="h-3 w-px bg-stone-200" />
          {copied ? (
            <span className="flex items-center gap-1 text-[#8B6520]">
              <Check className="size-3" />
              Copied
            </span>
          ) : (
            <span className="flex items-center gap-1 text-stone-400">
              <Copy className="size-3" />
              Copy
            </span>
          )}
        </button>
      </div>

      {/* Booking details card */}
      <div className="mt-8 overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
        {/* Top accent strip */}
        <div
          className={`h-1 w-full ${needsActionOrPayment ? "bg-orange-400" : "bg-[#E7AE59]"}`}
        />

        <div className="space-y-4 p-5">
          {/* Status badge */}
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-semibold uppercase tracking-widest text-stone-400">
              Booking details
            </span>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[10px] font-medium ${
                isConfirmed
                  ? "bg-teal-50 text-teal-700"
                  : "bg-orange-50 text-orange-700"
              }`}
            >
              <span
                className={`size-1.5 rounded-full ${
                  isConfirmed ? "bg-teal-500" : "bg-orange-500"
                }`}
              />
              {statusLabel}
            </span>
          </div>

          <div className="space-y-3">
            {/* Unit */}
            <div className="flex items-start gap-3">
              <div className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-stone-50">
                <MapPin className="size-4 text-stone-500" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[11px] text-stone-400">Unit</p>
                <p className="mt-0.5 text-sm font-semibold text-stone-900">
                  Unit {booking.unit_id}
                </p>
              </div>
            </div>

            {/* Date */}
            <div className="flex items-start gap-3">
              <div className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-stone-50">
                <Calendar className="size-4 text-stone-500" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[11px] text-stone-400">Date</p>
                <p className="mt-0.5 text-sm font-semibold text-stone-900">
                  {formatBookingDateLabel(booking.booking_date)}
                </p>
              </div>
            </div>

            {/* Schedule — match booking detail: start / end in 12h */}
            <div className="overflow-hidden rounded-xl border border-stone-100 bg-stone-50/50">
              <div className="grid gap-0 sm:grid-cols-2 sm:divide-x sm:divide-stone-200">
                <div className="flex items-start gap-2.5 p-3">
                  <Clock className="mt-0.5 size-4 shrink-0 text-stone-500" />
                  <div className="min-w-0 flex-1">
                    <p className="text-[11px] text-stone-400">Start booking time</p>
                    <p className="mt-0.5 text-sm font-semibold tabular-nums text-stone-900">
                      {scheduleWindow ? formatSlotHmAmPm(scheduleWindow.startHm) : "—"}
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-2.5 border-t border-stone-200 p-3 sm:border-t-0">
                  <Timer className="mt-0.5 size-4 shrink-0 text-stone-500" />
                  <div className="min-w-0 flex-1">
                    <p className="text-[11px] text-stone-400">End booking time</p>
                    <p className="mt-0.5 text-sm font-semibold tabular-nums text-stone-900">
                      {scheduleWindow ? formatSlotHmAmPm(scheduleWindow.endHm) : "—"}
                    </p>
                  </div>
                </div>
              </div>
              {scheduleDurationLabel ? (
                <p className="border-t border-stone-200 px-3 py-2 text-[11px] text-stone-500">
                  <span className="font-medium text-stone-700">Total duration:</span>{" "}
                  {scheduleDurationLabel}
                </p>
              ) : null}
            </div>
          </div>

          {/* Total price */}
          <div className="mt-5 flex items-baseline justify-between border-t border-dashed border-stone-200 pt-4">
            <span className="text-xs text-stone-500">Total amount</span>
            <div className="text-right">
              <span className="text-xl font-bold text-stone-900">
                ฿{booking.total_price.toLocaleString()}
              </span>
              <span className="ml-1.5 text-[11px] font-medium text-stone-400">
                {booking.currency_code}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Action buttons */}
      <div className="mt-6 space-y-2">
        <Button
          asChild
          className="h-11 w-full bg-[#E7AE59] text-white hover:bg-[#D49A42]"
        >
          <Link to={orgHref("bookings")}>View my bookings</Link>
        </Button>
        <Button asChild variant="outline" className="h-11 w-full">
          <Link to={orgHref("explore/floor-plan")}>Book another space</Link>
        </Button>
      </div>

      {/* Footer tip */}
      <p className="mt-6 text-center text-[11px] text-stone-400">{footerTip}</p>
    </div>
  );
}
