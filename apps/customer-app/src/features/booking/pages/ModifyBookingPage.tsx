import { useParams } from "react-router-dom";
import { Button } from "@repo/ui";
import { MOCK_UPCOMING_BOOKINGS } from "@customer-app/shared/mock";

export function ModifyBookingPage() {
  const { bookingId } = useParams();
  const b =
    MOCK_UPCOMING_BOOKINGS.find((x) => x.id === bookingId) ?? MOCK_UPCOMING_BOOKINGS[0];

  return (
    <div className="space-y-6">
      <p className="text-sm text-muted-foreground">
        Adjust date or time for <span className="font-medium text-foreground">{b.unitName}</span>.
      </p>
      <div className="rounded-2xl border border-border bg-card p-4">
        <label className="text-xs font-medium text-muted-foreground">New date</label>
        <input
          type="date"
          className="mt-1 w-full rounded-lg border border-border px-3 py-2 text-sm"
          defaultValue="2026-04-09"
        />
        <label className="mt-4 block text-xs font-medium text-muted-foreground">Time</label>
        <input
          type="text"
          className="mt-1 w-full rounded-lg border border-border px-3 py-2 text-sm"
          defaultValue="10:00 AM — 1:00 PM"
        />
        <p className="mt-4 text-sm text-muted-foreground">Price difference: ฿ 0 (dummy)</p>
        <Button className="mt-4 w-full">Save changes</Button>
      </div>
    </div>
  );
}
