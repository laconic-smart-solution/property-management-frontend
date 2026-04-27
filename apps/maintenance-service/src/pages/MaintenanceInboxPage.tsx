import { Link } from "react-router-dom";
import { Button } from "@repo/ui";
import { useMaintenanceTickets } from "../context/MaintenanceTicketsContext";
import { maintenanceStatusBadgeClass, maintenanceStatusLabel } from "../lib/maintenance-display";

function formatShort(iso: string) {
  try {
    return new Date(iso).toLocaleString(undefined, {
      dateStyle: "medium",
      timeStyle: "short",
    });
  } catch {
    return iso;
  }
}

export function MaintenanceInboxPage() {
  const { tickets, loading } = useMaintenanceTickets();

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button asChild>
          <Link to="/maintenance/new">New request</Link>
        </Button>
      </div>
      {loading ? (
        <p className="text-sm text-muted-foreground">Loading requests…</p>
      ) : null}
      <p className="text-sm text-muted-foreground">
        {tickets.length} request{tickets.length === 1 ? "" : "s"}
      </p>
      <ul className="space-y-3">
        {tickets.map((t) => (
          <li key={t.id}>
            <Link
              to={`/maintenance/tickets/${t.id}`}
              className="block rounded-2xl border border-border bg-card p-4 shadow-sm transition-colors hover:bg-accent/30"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1 space-y-1">
                  <p className="font-mono text-xs text-muted-foreground">{t.ticketNumber}</p>
                  <p className="font-semibold">{t.title}</p>
                  <p className="text-sm text-muted-foreground">
                    {t.entityType} #{t.entityId}
                  </p>
                  {t.createdByFullName ? (
                    <p className="text-xs text-muted-foreground">Created by {t.createdByFullName}</p>
                  ) : null}
                </div>
                <span
                  className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ${maintenanceStatusBadgeClass(t.status)}`}
                >
                  {maintenanceStatusLabel(t.status)}
                </span>
              </div>
              <p className="mt-2 text-xs text-muted-foreground">
                Submitted {formatShort(t.submittedAt)}
              </p>
            </Link>
          </li>
        ))}
      </ul>
      {tickets.length === 0 ? (
        <p className="text-sm text-muted-foreground">No requests yet.</p>
      ) : null}
    </div>
  );
}
