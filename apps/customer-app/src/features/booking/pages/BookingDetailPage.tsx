import { useParams } from "react-router-dom";
import { Link } from "react-router-dom";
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
import { MOCK_UPCOMING_BOOKINGS } from "@customer-app/shared/mock";
import { SpacePhotoPlaceholder } from "@customer-app/features/explore/components/SpacePhotoPlaceholder";

export function BookingDetailPage() {
  const { bookingId } = useParams();
  const b =
    MOCK_UPCOMING_BOOKINGS.find((x) => x.id === bookingId) ?? MOCK_UPCOMING_BOOKINGS[0];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-2">
        <span className="rounded-full bg-teal-50 px-3 py-1 text-sm font-medium text-teal-900">
          Confirmed
        </span>
        <span className="text-sm text-muted-foreground">Ref · {b.id.toUpperCase()}</span>
      </div>
      <div className="flex gap-3 rounded-2xl border border-border bg-card p-3">
        <SpacePhotoPlaceholder className="h-20 w-24 shrink-0 rounded-lg" />
        <div className="min-w-0">
          <p className="font-semibold">{b.unitName}</p>
          <p className="text-sm text-muted-foreground">
            {b.projectName} · {b.floorLabel}
          </p>
        </div>
      </div>
      <section className="rounded-2xl border border-border bg-card p-4">
        <h2 className="text-sm font-semibold">Schedule</h2>
        <p className="mt-2 text-sm">
          {b.dateLabel} · {b.startTime} — {b.endTime}
        </p>
      </section>
      <section className="rounded-2xl border border-border bg-card p-4">
        <h2 className="text-sm font-semibold">Pricing</h2>
        <p className="mt-2 text-sm">Total ฿ {b.totalThb.toLocaleString()} · Paid</p>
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
                This will cancel your reservation for {b.unitName} on {b.dateLabel}.
                Cancellation policy: full refund if cancelled 24h before start time.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Keep booking</AlertDialogCancel>
              <AlertDialogAction>Cancel booking</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </div>
  );
}
