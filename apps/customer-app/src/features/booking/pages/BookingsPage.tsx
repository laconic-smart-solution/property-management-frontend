import { Link } from "react-router-dom";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@repo/ui";
import { MOCK_UPCOMING_BOOKINGS } from "@customer-app/shared/mock";
import { cn } from "@customer-app/lib/cn";

export function BookingsPage() {
  return (
    <Tabs defaultValue="upcoming" className="w-full">
      <TabsList className="mb-4 w-full justify-start overflow-x-auto">
        <TabsTrigger value="upcoming">Upcoming</TabsTrigger>
        <TabsTrigger value="past">Past</TabsTrigger>
        <TabsTrigger value="cancelled">Cancelled</TabsTrigger>
      </TabsList>
      <TabsContent value="upcoming" className="space-y-3">
        {MOCK_UPCOMING_BOOKINGS.map((b) => (
          <Link
            key={b.id}
            to={`/bookings/${b.id}`}
            className="block rounded-2xl border border-border bg-card p-4 shadow-sm transition-colors hover:bg-accent/40"
          >
            <p className="text-xs text-muted-foreground">
              {b.dateLabel} · {b.startTime} — {b.endTime}
            </p>
            <p className="mt-1 font-semibold">{b.unitName}</p>
            <p className="text-sm text-muted-foreground">
              {b.projectName} · {b.floorLabel}
            </p>
            <div className="mt-3 flex items-center justify-between">
              <span
                className={cn(
                  "rounded-full px-2 py-0.5 text-[11px] font-medium capitalize",
                  b.status === "confirmed" && "bg-teal-50 text-teal-900",
                  b.status === "pending" && "bg-orange-50 text-orange-900",
                )}
              >
                {b.status}
              </span>
              <span className="text-sm font-semibold">฿ {b.totalThb.toLocaleString()}</span>
            </div>
          </Link>
        ))}
      </TabsContent>
      <TabsContent value="past">
        <p className="text-sm text-muted-foreground">Past bookings (dummy) will appear here.</p>
      </TabsContent>
      <TabsContent value="cancelled">
        <p className="text-sm text-muted-foreground">No cancelled bookings.</p>
      </TabsContent>
    </Tabs>
  );
}
