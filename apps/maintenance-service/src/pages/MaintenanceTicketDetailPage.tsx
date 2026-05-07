import { useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  Button,
  showToast,
} from "@repo/ui";
import { usePermissionAuthorization } from "@repo/admin-access";
import { useMaintenanceTickets } from "../context/MaintenanceTicketsContext";
import { MAINT_PERM } from "@maintenance-service/lib/maint-permission-codes";
import {
  maintenanceStatusBadgeClass,
  maintenanceStatusLabel,
  nextAdminStatus,
} from "../lib/maintenance-display";
function formatLong(iso: string) {
  try {
    return new Date(iso).toLocaleString(undefined, {
      dateStyle: "full",
      timeStyle: "short",
    });
  } catch {
    return iso;
  }
}

export function MaintenanceTicketDetailPage() {
  const { ticketId } = useParams();
  const { tickets, setTicketStatus, loading } = useMaintenanceTickets();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const { hasEveryPermission, hasPermission, isLoading: permLoading } =
    usePermissionAuthorization();

  const canViewDetail =
    !permLoading &&
    hasEveryPermission([MAINT_PERM.viewTicketDetail, MAINT_PERM.ticketRead]);
  const canUpdateStatus =
    !permLoading && hasPermission(MAINT_PERM.ticketUpdateStatus);
  const canLinkPropertyUnit =
    !permLoading && hasPermission(MAINT_PERM.propertyUnitRead);

  const ticket = useMemo(
    () => tickets.find((t) => t.id === ticketId) ?? null,
    [tickets, ticketId],
  );

  if (permLoading) {
    return (
      <p className="text-sm text-muted-foreground">Checking access…</p>
    );
  }

  if (!canViewDetail) {
    return (
      <div className="space-y-4 rounded-lg border border-border bg-muted/30 px-4 py-10 text-center text-sm text-muted-foreground">
        <p className="font-medium text-foreground">Cannot view this request</p>
        <p className="mt-2 text-xs">
          You need View Ticket Detail and Read Ticket to open a maintenance
          request.
        </p>
        <Button asChild variant="outline" size="sm">
          <Link to="/maintenance">Back</Link>
        </Button>
      </div>
    );
  }

  if (!ticket) {
    return (
      <div className="space-y-4">
        <p className="text-sm text-muted-foreground">Request not found.</p>
        <Button asChild variant="outline" size="sm">
          <Link to="/maintenance">Back to inbox</Link>
        </Button>
      </div>
    );
  }

  const next = nextAdminStatus(ticket.status);

  const applyNext = async () => {
    if (!next) return;
    await setTicketStatus(ticket.id, next);
    showToast.success({
      title: "Status updated",
      description: maintenanceStatusLabel(next),
    });
  };

  return (
    <div className="mx-auto space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <Button asChild variant="ghost" size="sm" className="-ml-2">
          <Link to="/maintenance">← Inbox</Link>
        </Button>
      </div>

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-mono text-sm text-muted-foreground">
            {ticket.ticketNumber}
          </p>
          <h2 className="mt-1 text-xl font-semibold">{ticket.title}</h2>
        </div>
        <span
          className={`rounded-full px-2.5 py-1 text-xs font-medium ${maintenanceStatusBadgeClass(ticket.status)}`}
        >
          {maintenanceStatusLabel(ticket.status)}
        </span>
      </div>

      <section className="rounded-2xl border border-border bg-card p-4">
        <h3 className="text-sm font-semibold">Target entity</h3>
        {ticket.entityType === "UNIT" && ticket.entityId ? (
          <p className="mt-1 text-sm text-muted-foreground">
            {canLinkPropertyUnit ? (
              <Link
                to={`/properties/units/${ticket.entityId}`}
                className="text-primary underline-offset-2 hover:underline"
              >
                {ticket.entityType} #{ticket.entityId}
              </Link>
            ) : (
              <span>
                {ticket.entityType} #{ticket.entityId}
              </span>
            )}
          </p>
        ) : (
          <p className="mt-1 text-sm text-muted-foreground">
            {ticket.entityType} #{ticket.entityId}
          </p>
        )}
      </section>

      <section className="rounded-2xl border border-border bg-card p-4">
        <h3 className="text-sm font-semibold">Description</h3>
        <p className="mt-2 whitespace-pre-wrap text-sm">{ticket.description}</p>
      </section>

      <section className="rounded-2xl border border-border bg-card p-4 text-sm text-muted-foreground">
        <p>Submitted {formatLong(ticket.submittedAt)}</p>
        <p className="mt-1">Last update {formatLong(ticket.updatedAt)}</p>
      </section>

      {canUpdateStatus ? (
        <section className="rounded-2xl border border-border bg-card p-4">
          <h3 className="text-sm font-semibold">Update status</h3>
          <p className="mt-1 text-xs text-muted-foreground">
            One step at a time: pending → doing → resolved.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            {next ? (
              <>
                <Button
                  type="button"
                  onClick={() => setConfirmOpen(true)}
                  disabled={loading}
                >
                  Mark as {maintenanceStatusLabel(next)}
                </Button>
                <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Change ticket status?</AlertDialogTitle>
                      <AlertDialogDescription>
                        {next === "INPROGRESS"
                          ? "This will set the ticket to Doing and change the linked unit to Maintenance status."
                          : "This will set the ticket to Resolved. You can still review ticket history afterward."}
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel disabled={loading}>
                        Cancel
                      </AlertDialogCancel>
                      <AlertDialogAction
                        disabled={loading}
                        onClick={() => void applyNext()}
                      >
                        Confirm
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </>
            ) : (
              <p className="text-sm text-muted-foreground">
                No further status changes.
              </p>
            )}
          </div>
        </section>
      ) : null}
    </div>
  );
}
