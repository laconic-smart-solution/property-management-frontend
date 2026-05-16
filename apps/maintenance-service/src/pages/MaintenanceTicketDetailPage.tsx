import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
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
  Input,
  Label,
  showToast,
} from "@repo/ui";
import { usePermissionAuthorization } from "@repo/admin-access";
import { maintenanceTicketsQueryKeys, useMaintenanceTickets } from "../context/MaintenanceTicketsContext";
import { maintenanceTicketService } from "../shared/services/maintenance-ticket.service";
import { MAINT_PERM } from "../lib/maint-permission-codes";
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
  const { setTicketStatus } = useMaintenanceTickets();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [statusActionPending, setStatusActionPending] = useState(false);
  const [approveChargeThb, setApproveChargeThb] = useState("");
  const [approveTotalJobThb, setApproveTotalJobThb] = useState("");
  const { hasEveryPermission, hasPermission, isLoading: permLoading } =
    usePermissionAuthorization();

  const canViewDetail =
    !permLoading &&
    hasEveryPermission([MAINT_PERM.viewTicketDetail, MAINT_PERM.ticketRead]);
  const canUpdateStatus =
    !permLoading && hasPermission(MAINT_PERM.ticketUpdateStatus);
  const canLinkPropertyUnit =
    !permLoading && hasPermission(MAINT_PERM.propertyUnitRead);

  const ticketQuery = useQuery({
    queryKey: maintenanceTicketsQueryKeys.detail(ticketId),
    queryFn: () => maintenanceTicketService.getByIdAdmin(ticketId!),
    enabled: Boolean(ticketId) && canViewDetail,
  });

  const ticket = ticketQuery.data ?? null;
  const detailBusy = ticketQuery.isFetching || statusActionPending;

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

  if (ticketQuery.isPending) {
    return <p className="text-sm text-muted-foreground">Loading request…</p>;
  }

  if (ticketQuery.isError) {
    return (
      <div className="space-y-4">
        <p className="text-sm text-destructive">
          {ticketQuery.error instanceof Error ? ticketQuery.error.message : "Could not load request."}
        </p>
        <Button type="button" variant="outline" size="sm" onClick={() => void ticketQuery.refetch()}>
          Retry
        </Button>
        <Button asChild variant="outline" size="sm">
          <Link to="/maintenance">Back to inbox</Link>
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
    setStatusActionPending(true);
    try {
      if (next === "APPROVED") {
        const n = Number(approveChargeThb);
        if (!Number.isFinite(n) || n <= 0) {
          showToast.error({
            title: "Customer charge required",
            description: "Enter a positive amount in THB for the tax invoice.",
          });
          return;
        }
        const totalRaw = approveTotalJobThb.trim();
        let totalMaintenanceThb: number | undefined;
        if (totalRaw !== "") {
          const t = Number(totalRaw);
          if (!Number.isFinite(t) || t <= 0) {
            showToast.error({
              title: "Total maintenance amount",
              description: "Enter a positive total job cost in THB, or leave blank.",
            });
            return;
          }
          if (t < n) {
            showToast.error({
              title: "Total must cover customer charge",
              description: "Total maintenance (THB) cannot be less than the customer charge.",
            });
            return;
          }
          totalMaintenanceThb = t;
        }
        await setTicketStatus(ticket.id, next, {
          customerChargeThb: n,
          ...(totalMaintenanceThb != null ? { totalMaintenanceThb } : {}),
        });
      } else {
        await setTicketStatus(ticket.id, next);
      }
      setApproveChargeThb("");
      setApproveTotalJobThb("");
      setConfirmOpen(false);
      showToast.success({
        title: "Status updated",
        description: maintenanceStatusLabel(next),
      });
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "Update failed.";
      showToast.error({ title: "Could not update status", description: msg });
    } finally {
      setStatusActionPending(false);
    }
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
            Pending → approve (invoice) → doing → resolved.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            {next ? (
              <>
                <Button
                  type="button"
                  onClick={() => setConfirmOpen(true)}
                  disabled={detailBusy}
                >
                  Mark as {maintenanceStatusLabel(next)}
                </Button>
                <AlertDialog
                  open={confirmOpen}
                  onOpenChange={(open) => {
                    setConfirmOpen(open);
                    if (!open) {
                      setApproveChargeThb("");
                      setApproveTotalJobThb("");
                    }
                  }}
                >
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Change ticket status?</AlertDialogTitle>
                      <AlertDialogDescription asChild>
                        <div className="space-y-3 text-sm text-muted-foreground">
                          {next === "APPROVED" ? (
                            <>
                              <p>
                                This approves the request under your account, issues a
                                tax invoice for the customer charge below, and notifies
                                the customer to pay online. For admin-only billing
                                (no customer PayNi step), create the ticket from Admin →
                                New request with billing options instead.
                              </p>
                              <div className="space-y-2 text-foreground">
                                <Label htmlFor="mt-approve-thb">
                                  Customer charge (THB)
                                </Label>
                                <Input
                                  id="mt-approve-thb"
                                  type="number"
                                  inputMode="decimal"
                                  min={0}
                                  step="0.01"
                                  placeholder="e.g. 1500"
                                  value={approveChargeThb}
                                  onChange={(e) =>
                                    setApproveChargeThb(e.target.value)
                                  }
                                  className="max-w-[220px]"
                                />
                                <Label htmlFor="mt-approve-total-thb">
                                  Total maintenance work (THB, optional)
                                </Label>
                                <p className="text-xs text-muted-foreground">
                                  Full job cost if higher than the customer charge; difference is
                                  recorded as borne by management on the invoice PDF.
                                </p>
                                <Input
                                  id="mt-approve-total-thb"
                                  type="number"
                                  inputMode="decimal"
                                  min={0}
                                  step="0.01"
                                  placeholder="Same as charge if left blank"
                                  value={approveTotalJobThb}
                                  onChange={(e) =>
                                    setApproveTotalJobThb(e.target.value)
                                  }
                                  className="max-w-[220px]"
                                />
                              </div>
                            </>
                          ) : null}
                          {next === "INPROGRESS" ? (
                            <p>
                              This will set the ticket to Doing and change the
                              linked unit to Maintenance status.
                            </p>
                          ) : null}
                          {next === "RESOLVED" ? (
                            <p>
                              This will set the ticket to Resolved. You can still
                              review ticket history afterward.
                            </p>
                          ) : null}
                        </div>
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel disabled={detailBusy}>
                        Cancel
                      </AlertDialogCancel>
                      <AlertDialogAction
                        disabled={detailBusy}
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
