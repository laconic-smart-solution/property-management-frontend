import { Check } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { Button } from "@repo/ui";
import { extractApiErrorMessage } from "@repo/booking-reservation";
import {
  customerStatusLabel,
  formatBookingDateLabel,
  formatSlotsRange,
} from "@customer-app/features/booking/lib/customer-booking-display";
import { useMyCustomerBooking } from "@customer-app/shared/queries/customer-booking.query";

export function BookingConfirmationPage() {
  const { bookingId } = useParams();
  const bookingQuery = useMyCustomerBooking(bookingId);
  const booking = bookingQuery.data ?? null;
  const loading = bookingQuery.isPending;
  const error = bookingQuery.isError
    ? extractApiErrorMessage(bookingQuery.error)
    : null;

  if (loading) {
    return (
      <div className="flex flex-col items-center py-8 text-center text-sm text-muted-foreground">
        Loading confirmation…
      </div>
    );
  }

  if (!booking) {
    return (
      <div className="flex flex-col items-center gap-4 py-8 text-center">
        <p className="text-sm text-muted-foreground">
          {error ?? "We could not load this booking."}
        </p>
        <Button asChild>
          <Link to="/bookings">My bookings</Link>
        </Button>
      </div>
    );
  }

  const ref = booking.booking_reference || booking.id;
  const pending = booking.status === "PENDING_APPROVAL";
  const statusLabel = customerStatusLabel(booking.status);

  return (
    <div className="flex flex-col items-center py-8 text-center">
      <div
        className={`flex h-16 w-16 items-center justify-center rounded-full text-primary ${
          pending ? "bg-orange-50" : "bg-primary/15"
        }`}
      >
        <Check className="size-8" strokeWidth={2.5} />
      </div>
      <h1 className="mt-6 text-2xl font-bold text-foreground">
        {pending ? "Booking submitted" : "Booking confirmed!"}
      </h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Reference · {ref}
        <span className="ml-2 text-xs">({statusLabel})</span>
      </p>
      {pending ? (
        <p className="mt-2 max-w-md text-sm text-muted-foreground">
          Pending approval from property management. We&apos;ll notify you when it&apos;s confirmed.
        </p>
      ) : null}
      <div className="mt-8 w-full max-w-md rounded-2xl border border-border bg-card p-4 text-left text-sm shadow-sm">
        <p>{formatBookingDateLabel(booking.booking_date)}</p>
        <p className="mt-1 font-medium">Unit {booking.unit_id}</p>
        <p className="text-muted-foreground">
          Time: {formatSlotsRange(booking.slots) || "-"}
        </p>
        <p className="mt-3 font-semibold">
          Total ฿ {booking.total_price.toLocaleString()} {booking.currency_code}
        </p>
      </div>
      <div className="mt-8 flex w-full max-w-md flex-col gap-2">
        <Button asChild>
          <Link to="/bookings">View my bookings</Link>
        </Button>
        <Button asChild variant="outline">
          <Link to="/explore/floor-plan">Book another</Link>
        </Button>
      </div>
    </div>
  );
}
