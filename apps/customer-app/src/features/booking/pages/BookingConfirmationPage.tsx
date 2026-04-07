import { Check } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { Button } from "@repo/ui";

export function BookingConfirmationPage() {
  const { bookingId } = useParams();

  return (
    <div className="flex flex-col items-center py-8 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary/15 text-primary">
        <Check className="size-8" strokeWidth={2.5} />
      </div>
      <h1 className="mt-6 text-2xl font-bold text-foreground">Booking confirmed!</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Reference · {(bookingId ?? "BK-0000").toUpperCase()}
      </p>
      <div className="mt-8 w-full max-w-md rounded-2xl border border-border bg-card p-4 text-left text-sm shadow-sm">
        <p>Tue, 8 Apr 2026 · 9:00 AM — 12:00 PM</p>
        <p className="mt-1 font-medium">Meeting Room Alpha</p>
        <p className="text-muted-foreground">Siam Square Hub · Floor 3</p>
        <p className="mt-3 font-semibold">Total ฿ 1,650</p>
      </div>
      <div className="mt-8 flex w-full max-w-md flex-col gap-2">
        <Button asChild>
          <Link to="/bookings">View my bookings</Link>
        </Button>
        <Button asChild variant="outline">
          <Link to="/explore">Book another</Link>
        </Button>
      </div>
    </div>
  );
}
