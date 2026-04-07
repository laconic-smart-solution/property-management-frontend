import { Link } from "react-router-dom";

const items = [
  {
    title: "Booking confirmed",
    body: "Your booking for Meeting Room Alpha on 8 Apr has been confirmed.",
    time: "2 hours ago",
    unread: true,
    action: { label: "View booking", to: "/bookings/bk-1" },
  },
  {
    title: "Payment reminder",
    body: "Invoice INV-2026-0042 (฿ 8,500) is due on 15 Apr.",
    time: "Yesterday",
    unread: true,
    action: { label: "Pay now", to: "/billing/inv-1/pay" },
  },
  {
    title: "Maintenance update",
    body: "Your request #MR-0023 has been assigned to a technician.",
    time: "2 days ago",
    unread: false,
  },
];

export function NotificationsPage() {
  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <button type="button" className="text-sm font-medium text-primary hover:underline">
          Mark all as read
        </button>
      </div>
      <ul className="space-y-2">
        {items.map((n) => (
          <li
            key={n.title}
            className="rounded-2xl border border-border bg-card p-4 shadow-sm"
          >
            <div className="flex gap-2">
              {n.unread ? <span className="mt-1 size-2 shrink-0 rounded-full bg-primary" /> : <span className="w-2" />}
              <div className="min-w-0 flex-1">
                <p
                  className={
                    n.unread ? "font-semibold text-foreground" : "font-medium text-muted-foreground"
                  }
                >
                  {n.title}
                </p>
                <p className="mt-1 text-sm text-muted-foreground">{n.body}</p>
                <p className="mt-2 text-xs text-muted-foreground">{n.time}</p>
                {n.action ? (
                  <Link
                    to={n.action.to}
                    className="mt-2 inline-block text-sm font-medium text-primary hover:underline"
                  >
                    {n.action.label} →
                  </Link>
                ) : null}
              </div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
