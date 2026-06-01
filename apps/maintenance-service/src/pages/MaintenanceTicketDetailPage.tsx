import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Button, showToast } from "@repo/ui";
import { usePermissionAuthorization } from "@repo/admin-access";
import { maintenanceTicketsQueryKeys, useMaintenanceTickets } from "../context/MaintenanceTicketsContext";
import { maintenanceTicketService } from "../shared/services/maintenance-ticket.service";
import { MAINT_PERM } from "../lib/maint-permission-codes";
import {
  maintenanceStatusBadgeClass,
  maintenanceStatusLabel,
  nextAdminAction,
} from "../lib/maintenance-display";
import { NegotiateMaintenanceChargeDialog } from "../features/components/NegotiateMaintenanceChargeDialog";
import { IssueMaintenanceInvoiceDialog } from "../features/components/IssueMaintenanceInvoiceDialog";
import { StartMaintenanceWorkDialog } from "../features/components/StartMaintenanceWorkDialog";
import { ResolveMaintenanceTicketDialog } from "../features/components/ResolveMaintenanceTicketDialog";
import { maintenanceBillingService } from "../shared/services/maintenance-billing.service";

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

function formatThb(amount: number | undefined) {
  if (amount == null || !Number.isFinite(amount)) return "—";
  return amount.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 2 });
}

export function MaintenanceTicketDetailPage() {
  const { ticketId } = useParams();
  const { setTicketStatus, proposeCharge } = useMaintenanceTickets();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [startWorkDialogOpen, setStartWorkDialogOpen] = useState(false);
  const [negotiateDialogOpen, setNegotiateDialogOpen] = useState(false);
  const [approveDialogOpen, setApproveDialogOpen] = useState(false);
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

  const ticketNumericId =
    ticket?.id != null && /^\d+$/.test(ticket.id) ? Number(ticket.id) : undefined;

  const maintenanceInvoiceQuery = useQuery({
    queryKey: ["maintenance-ticket-tax-invoice", ticketNumericId],
    queryFn: () =>
      maintenanceBillingService.getLatestTaxInvoiceByTicketId(ticketNumericId!),
    enabled:
      ticket?.status === "APPROVED" &&
      typeof ticketNumericId === "number" &&
      ticketNumericId > 0,
  });

  const action = ticket ? nextAdminAction(ticket.status) : null;

  useEffect(() => {
    if (!ticket || !negotiateDialogOpen) return;
    if (ticket.proposedCustomerChargeThb != null) {
      setApproveChargeThb(String(ticket.proposedCustomerChargeThb));
    } else {
      setApproveChargeThb("");
    }
    if (ticket.proposedTotalMaintenanceThb != null) {
      setApproveTotalJobThb(String(ticket.proposedTotalMaintenanceThb));
    } else {
      setApproveTotalJobThb("");
    }
  }, [ticket, negotiateDialogOpen]);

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

  const parseChargeInputs = () => {
    const n = Number(approveChargeThb);
    if (!Number.isFinite(n) || n <= 0) {
      showToast.error({
        title: "Customer charge required",
        description: "Enter a positive amount in THB.",
      });
      return null;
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
        return null;
      }
      if (t < n) {
        showToast.error({
          title: "Total must cover customer charge",
          description: "Total maintenance (THB) cannot be less than the customer charge.",
        });
        return null;
      }
      totalMaintenanceThb = t;
    }
    return { customerChargeThb: n, totalMaintenanceThb };
  };

  const applyNegotiateDialog = async () => {
    const amounts = parseChargeInputs();
    if (!amounts) return;
    setStatusActionPending(true);
    try {
      await proposeCharge(ticket.id, amounts);
      showToast.success({
        title: "Proposal sent",
        description: "The customer was notified to confirm the charge.",
      });
      setApproveChargeThb("");
      setApproveTotalJobThb("");
      setNegotiateDialogOpen(false);
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "Update failed.";
      showToast.error({ title: "Could not update", description: msg });
    } finally {
      setStatusActionPending(false);
    }
  };

  const applyApproveInvoice = async () => {
    const charge = ticket.proposedCustomerChargeThb;
    if (charge == null || !Number.isFinite(charge) || charge <= 0) {
      showToast.error({
        title: "Missing confirmed charge",
        description: "No customer-confirmed amount is on this request.",
      });
      return;
    }
    setStatusActionPending(true);
    try {
      await setTicketStatus(ticket.id, "APPROVED", {
        customerChargeThb: charge,
        ...(ticket.proposedTotalMaintenanceThb != null &&
        Number.isFinite(ticket.proposedTotalMaintenanceThb)
          ? { totalMaintenanceThb: ticket.proposedTotalMaintenanceThb }
          : {}),
      });
      showToast.success({
        title: "Invoice issued",
        description: maintenanceStatusLabel("APPROVED"),
      });
      setApproveDialogOpen(false);
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "Update failed.";
      showToast.error({ title: "Could not issue invoice", description: msg });
    } finally {
      setStatusActionPending(false);
    }
  };

  const applyStatusNext = async () => {
    if (!action || action.kind !== "status") return;
    setStatusActionPending(true);
    try {
      await setTicketStatus(ticket.id, action.status);
      setConfirmOpen(false);
      showToast.success({
        title: "Status updated",
        description: maintenanceStatusLabel(action.status),
      });
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "Update failed.";
      showToast.error({ title: "Could not update status", description: msg });
    } finally {
      setStatusActionPending(false);
    }
  };

  const entityLabel = ticket.entityLabel?.trim()
    ? ticket.entityLabel
    : `${ticket.entityType} #${ticket.entityId}`;

  const primaryButtonLabel = () => {
    if (!action) return null;
    if (action.kind === "propose") {
      return ticket.status === "AWAITING_CUSTOMER_CONFIRMATION"
        ? "Update proposal"
        : "Negotiate with customer";
    }
    if (action.kind === "approve") return "Approve & issue invoice";
    return `Mark as ${maintenanceStatusLabel(action.status)}`;
  };

  const label = primaryButtonLabel();
  const statusTransition = action?.kind === "status" ? action.status : null;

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

      {(ticket.proposedCustomerChargeThb != null ||
        ticket.status === "AWAITING_CUSTOMER_CONFIRMATION" ||
        ticket.status === "CUSTOMER_CONFIRMED") && (
        <section className="rounded-2xl border border-border bg-card p-4">
          <h3 className="text-sm font-semibold">Proposed charge</h3>
          <p className="mt-2 text-sm text-muted-foreground">
            Customer charge:{" "}
            <span className="font-medium text-foreground">
              ฿{formatThb(ticket.proposedCustomerChargeThb)} THB
            </span>
            {ticket.proposedTotalMaintenanceThb != null ? (
              <>
                {" "}
                · Total job:{" "}
                <span className="font-medium text-foreground">
                  ฿{formatThb(ticket.proposedTotalMaintenanceThb)} THB
                </span>
              </>
            ) : null}
          </p>
          {ticket.customerConfirmedAt ? (
            <p className="mt-1 text-xs text-teal-800">
              Customer confirmed {formatLong(ticket.customerConfirmedAt)}
            </p>
          ) : ticket.status === "AWAITING_CUSTOMER_CONFIRMATION" ? (
            <p className="mt-1 text-xs text-orange-800">
              Waiting for the customer to confirm this amount.
            </p>
          ) : null}
        </section>
      )}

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
            Pending → negotiate (customer confirms) → approve (invoice) → doing → resolved.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            {label && action ? (
              <>
                <Button
                  type="button"
                  onClick={() => {
                    if (action.kind === "propose") {
                      setNegotiateDialogOpen(true);
                    } else if (action.kind === "approve") {
                      setApproveDialogOpen(true);
                    } else if (action.kind === "status" && action.status === "INPROGRESS") {
                      setStartWorkDialogOpen(true);
                    } else {
                      setConfirmOpen(true);
                    }
                  }}
                  disabled={detailBusy}
                >
                  {label}
                </Button>

                <NegotiateMaintenanceChargeDialog
                  open={negotiateDialogOpen}
                  onOpenChange={(open) => {
                    setNegotiateDialogOpen(open);
                    if (!open) {
                      setApproveChargeThb("");
                      setApproveTotalJobThb("");
                    }
                  }}
                  isUpdate={ticket.status === "AWAITING_CUSTOMER_CONFIRMATION"}
                  busy={detailBusy}
                  customerChargeThb={approveChargeThb}
                  onCustomerChargeThbChange={setApproveChargeThb}
                  totalJobThb={approveTotalJobThb}
                  onTotalJobThbChange={setApproveTotalJobThb}
                  onConfirm={() => void applyNegotiateDialog()}
                />
                {ticket.proposedCustomerChargeThb != null ? (
                  <IssueMaintenanceInvoiceDialog
                    open={approveDialogOpen}
                    onOpenChange={setApproveDialogOpen}
                    busy={detailBusy}
                    ticketNumber={ticket.ticketNumber}
                    title={ticket.title}
                    entityLabel={entityLabel}
                    customerChargeThb={ticket.proposedCustomerChargeThb}
                    totalMaintenanceThb={ticket.proposedTotalMaintenanceThb}
                    customerConfirmedAt={ticket.customerConfirmedAt}
                    onConfirm={() => void applyApproveInvoice()}
                  />
                ) : null}
                <StartMaintenanceWorkDialog
                  open={startWorkDialogOpen}
                  onOpenChange={setStartWorkDialogOpen}
                  busy={detailBusy}
                  ticketNumber={ticket.ticketNumber}
                  title={ticket.title}
                  entityLabel={entityLabel}
                  invoice={maintenanceInvoiceQuery.data}
                  invoiceLoading={maintenanceInvoiceQuery.isPending}
                  onConfirm={async () => {
                    if (!action || action.kind !== "status") return;
                    setStatusActionPending(true);
                    try {
                      await setTicketStatus(ticket.id, "INPROGRESS");
                      setStartWorkDialogOpen(false);
                      showToast.success({
                        title: "Work started",
                        description: maintenanceStatusLabel("INPROGRESS"),
                      });
                    } catch (e: unknown) {
                      const msg = e instanceof Error ? e.message : "Update failed.";
                      showToast.error({ title: "Could not update status", description: msg });
                    } finally {
                      setStatusActionPending(false);
                    }
                  }}
                />
                <ResolveMaintenanceTicketDialog
                  open={confirmOpen && statusTransition === "RESOLVED"}
                  onOpenChange={setConfirmOpen}
                  busy={detailBusy}
                  entityType={ticket.entityType}
                  entityId={ticket.entityId}
                  entityLabel={entityLabel}
                  unitStatusBeforeMaintenance={ticket.unitStatusBeforeMaintenance}
                  linkedUnitCurrentStatus={ticket.linkedUnitCurrentStatus}
                  onConfirm={() => void applyStatusNext()}
                />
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
