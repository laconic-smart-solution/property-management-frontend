import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Button } from "@repo/ui";
import type { CustomerBooking } from "@repo/booking-reservation";
import { bookingService, extractApiErrorMessage } from "@repo/booking-reservation";
import { formatBookingDateLabel, formatSlotsRange } from "@customer-app/features/booking/lib/customer-booking-display";

export function ModifyBookingPage() {
  const { bookingId } = useParams();
  const [booking, setBooking] = useState<CustomerBooking | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!bookingId) return;
    void bookingService
      .getMyCustomerBookingById(bookingId)
      .then((b) => setBooking(b ?? null))
      .catch((e: unknown) => setError(extractApiErrorMessage(e)));
  }, [bookingId]);

  if (error) {
    return <p className="text-sm text-destructive">{error}</p>;
  }

  if (!booking) {
    return <p className="text-sm text-muted-foreground">Loading…</p>;
  }

  const b = booking;

  return (
    <div className="space-y-6">
      <p className="text-sm text-muted-foreground">
        Adjust date or time for <span className="font-medium text-foreground">Unit {b.unit_id}</span>.
      </p>
      <p className="text-xs text-muted-foreground">
        Current: {formatBookingDateLabel(b.booking_date)} · {formatSlotsRange(b.slots)}
      </p>
      <div className="rounded-2xl border border-border bg-card p-4">
        <label className="text-xs font-medium text-muted-foreground" htmlFor="nb-date">
          New date
        </label>
        <input
          id="nb-date"
          type="date"
          className="mt-1 w-full rounded-lg border border-border px-3 py-2 text-sm"
          defaultValue={b.booking_date}
          disabled
        />
        <label className="mt-4 block text-xs font-medium text-muted-foreground" htmlFor="nb-time">
          Time slots
        </label>
        <input
          id="nb-time"
          type="text"
          readOnly
          className="mt-1 w-full rounded-lg border border-border px-3 py-2 text-sm bg-muted"
          value={formatSlotsRange(b.slots)}
        />
        <p className="mt-4 text-sm text-muted-foreground">
          Changes are not saved yet — customer modify API is not defined in the OpenAPI spec.
        </p>
        <Button className="mt-4 w-full" type="button" disabled>
          Save changes
        </Button>
        <Button asChild variant="outline" className="mt-2 w-full">
          <Link to={`/bookings/${b.id}`}>Back to booking</Link>
        </Button>
      </div>
    </div>
  );
}
