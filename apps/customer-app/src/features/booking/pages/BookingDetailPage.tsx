import { Link, useParams } from "react-router-dom";
import { Button } from "@repo/ui";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@repo/ui";
import { extractApiErrorMessage } from "@repo/booking-reservation";
import { SpacePhotoPlaceholder } from "@customer-app/features/explore/components/SpacePhotoPlaceholder";
import {
  formatBookingDateLabel,
  formatSlotsRange,
} from "@customer-app/features/booking/lib/customer-booking-display";
import { useMyCustomerBooking } from "@customer-app/shared/queries/customer-booking.query";

export function BookingDetailPage() {
  const { bookingId } = useParams();
  const bookingQuery = useMyCustomerBooking(bookingId);
  const booking = bookingQuery.data ?? null;
  const loading = bookingQuery.isPending;
  const error = bookingQuery.isError
    ? extractApiErrorMessage(bookingQuery.error)
    : null;

  if (loading) {
    return <p className="text-sm text-muted-foreground">Loading booking…</p>;
  }

  if (error || !booking) {
    return (
      <div className="space-y-4">
        <p className="text-sm text-destructive">{error ?? "Booking not found."}</p>
        <Button asChild variant="outline">
          <Link to="/bookings">Back to bookings</Link>
        </Button>
      </div>
    );
  }

  const b = booking;
  const statusLabel = b.status.replaceAll("_", " ");

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-2">
        <span className="rounded-full bg-teal-50 px-3 py-1 text-sm font-medium text-teal-900">
          {statusLabel}
        </span>
        <span className="text-sm text-muted-foreground">
          Ref · {b.booking_reference || b.id}
        </span>
      </div>
      <div className="flex gap-3 rounded-2xl border border-border bg-card p-3">
        <SpacePhotoPlaceholder className="h-20 w-24 shrink-0 rounded-lg" />
        <div className="min-w-0">
          <p className="font-semibold">Unit {b.unit_id}</p>
          <p className="text-sm text-muted-foreground">{formatSlotsRange(b.slots) || "-"}</p>
        </div>
      </div>
      <section className="rounded-2xl border border-border bg-card p-4">
        <h2 className="text-sm font-semibold">Schedule</h2>
        <p className="mt-2 text-sm">{formatBookingDateLabel(b.booking_date)}</p>
      </section>
      <section className="rounded-2xl border border-border bg-card p-4">
        <h2 className="text-sm font-semibold">Pricing</h2>
        <p className="mt-2 text-sm">
          Total ฿ {b.total_price.toLocaleString()} {b.currency_code}
        </p>
      </section>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Button asChild variant="outline" className="flex-1">
          <Link to={`/bookings/${b.id}/modify`}>Modify booking</Link>
        </Button>
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="outline" className="flex-1 border-destructive text-destructive">
              Cancel booking
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Cancel booking?</AlertDialogTitle>
              <AlertDialogDescription>
                Cancellation for unit {b.unit_id} on{" "}
                {formatBookingDateLabel(b.booking_date)} may be subject to site policy. This demo does not call
                the API yet.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Keep booking</AlertDialogCancel>
              <AlertDialogAction>Close</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </div>
  );
}
