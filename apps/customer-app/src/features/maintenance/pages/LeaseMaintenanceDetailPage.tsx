import { Link, Navigate, useParams } from "react-router-dom";
import { appHref } from "@customer-app/shared/lib/app-href";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button, showToast } from "@repo/ui";
import { ConfirmAlertDialog } from "@customer-app/components/ConfirmAlertDialog";
import { ArrowLeft, ClipboardList, Clock, HandCoins, Wrench } from "lucide-react";
import { isInactiveCustomerLeaseStatus } from "@customer-app/features/leases/lib/customer-lease-visibility";
import { parseLeaseContractRouteId } from "@customer-app/features/leases/lib/parse-lease-route-id";
import {
  leaseContractHasMaintenanceEntity,
  leaseListTitle,
} from "@customer-app/features/leases/lib/lease-contract-view";
import { useCustomerLeaseContract } from "@customer-app/shared/queries/customer-lease-contract.query";
import { useMaintenanceTickets } from "../context/MaintenanceTicketsContext";
import { MaintenanceProgress } from "../components/MaintenanceProgress";
import { spacesHubHref } from "@customer-app/features/spaces/lib/spaces-hub";

import {
  maintenanceStatusBadgeClass,
  maintenanceStatusLabel,
} from "../lib/maintenance-display";
import { customerMaintenanceTicketService } from "@customer-app/shared/services/customer-maintenance-ticket.service";
import { BookingInvoiceSection } from "@customer-app/features/booking/components/BookingInvoiceSection";
import {
  useCheckoutMyInvoice,
  useMyMaintenanceTicketInvoice,
} from "@customer-app/shared/queries/customer-invoice.query";

function formatLong(iso: string) {
  try {
    return new Date(iso).toLocaleString(undefined, {
      dateStyle: "medium",
      timeStyle: "short",
    });
  } catch {
    return iso;
  }
}

export function LeaseMaintenanceDetailPage() {  const { leaseId, ticketId } = useParams();
  const contractId = parseLeaseContractRouteId(leaseId);
  const leaseQuery = useCustomerLeaseContract(contractId);
  const contract = leaseQuery.data;
  const { tickets, loading, refresh } = useMaintenanceTickets();
  const queryClient = useQueryClient();
  const [confirmChargeOpen, setConfirmChargeOpen] = useState(false);

  const ticketFromList =
    ticketId != null
      ? tickets.find((t) => t.id === ticketId && t.leaseId === String(contractId ?? ""))
      : undefined;

  const ticketDetailQuery = useQuery({
    queryKey: ["customer-maintenance-ticket-detail", ticketId],
    queryFn: () => customerMaintenanceTicketService.getMineById(ticketId ?? ""),
    enabled: Boolean(ticketId?.trim()) && ticketFromList == null,
  });

  const ticket = ticketFromList ?? ticketDetailQuery.data ?? null;

  const numericTicketId =
    ticket?.id != null ? Number(ticket.id) : undefined;
  const resolvedTicketId =
    typeof numericTicketId === "number" && Number.isFinite(numericTicketId)
      ? numericTicketId
      : undefined;

  const invoiceQuery = useMyMaintenanceTicketInvoice(resolvedTicketId);
  const checkoutInvoiceMutation = useCheckoutMyInvoice();

  const confirmChargeMutation = useMutation({
    mutationFn: () => customerMaintenanceTicketService.confirmProposedChargeMine(ticketId ?? ""),
    onSuccess: async () => {
      await refresh();
      await queryClient.invalidateQueries({
        queryKey: ["customer-maintenance-ticket-detail", ticketId],
      });
      showToast.success({
        title: "Charge confirmed",
        description: "Property management can now issue your maintenance invoice.",
      });
    },
    onError: (e: Error) => {
      showToast.error({
        title: "Could not confirm",
        description: e.message || "Please try again.",
      });
    },
  });

  if (leaseId != null && contractId == null) {
    return <Navigate to={appHref("leases")} replace />;
  }

  const idStr = contractId != null ? String(contractId) : "";

  if (
    !leaseQuery.isPending &&
    !leaseQuery.isError &&
    contract == null &&
    contractId != null
  ) {
    return <Navigate to={appHref("leases")} replace />;
  }

  if (
    !leaseQuery.isPending &&
    !leaseQuery.isError &&
    contract != null &&
    isInactiveCustomerLeaseStatus(contract.status)
  ) {
    return <Navigate to={appHref("leases")} replace />;
  }

  if (
    !leaseQuery.isPending &&
    !leaseQuery.isError &&
    contract != null &&
    !leaseContractHasMaintenanceEntity(contract)
  ) {
    return <Navigate to={appHref(`leases/${idStr}`)} replace />;
  }

  const detailLoading = ticketDetailQuery.isPending && ticketFromList == null;

  if ((loading || detailLoading) && !ticket) {
    return (
      <div className="mx-auto max-w-2xl space-y-4 pb-10">
        <div className="h-9 w-32 animate-pulse rounded-md bg-muted" />
        <div className="h-40 animate-pulse rounded-2xl border border-border bg-card" />
        <div className="h-32 animate-pulse rounded-2xl border border-border bg-card" />
      </div>
    );
  }

  if (!ticket) {
    return (
      <div className="mx-auto space-y-6 pb-10">
        <Button
          asChild
          variant="ghost"
          size="sm"
          className="-ml-2 h-9 gap-1.5 px-2 text-muted-foreground hover:text-foreground"
        >
          <Link to={spacesHubHref("maintenance")}>
            <ArrowLeft className="size-4" />
            My Spaces
          </Link>
        </Button>
        <div className="rounded-2xl border border-dashed border-border bg-muted/15 px-6 py-10 text-center">
          <Wrench
            className="mx-auto size-10 text-muted-foreground/60"
            aria-hidden
          />
          <p className="mt-4 text-sm font-medium text-foreground">
            Request not found
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            It may have been removed or the link is incorrect.
          </p>
          <Button asChild variant="outline" className="mt-6">
            <Link to={appHref(`leases/${idStr}/maintenance`)}>
              Back to requests
            </Link>
          </Button>
        </div>
      </div>
    );
  }

  const pctSnapshot = ticket.customerFeePercentageSnapshot;
  const pctLabel =
    typeof pctSnapshot === "number" && Number.isFinite(pctSnapshot)
      ? pctSnapshot.toLocaleString(undefined, {
          minimumFractionDigits: 0,
          maximumFractionDigits: 2,
        })
      : null;

  return (
    <div className="mx-auto max-w-3xl space-y-6 pb-10">
      <Button
        asChild
        variant="ghost"
        size="sm"
        className="-ml-2 h-9 gap-1.5 px-2 text-muted-foreground hover:text-foreground"
      >
        <Link to={spacesHubHref("maintenance")}>
          <ArrowLeft className="size-4" />
          My Spaces
        </Link>
      </Button>

      {/* Hero */}
      <header className="relative overflow-hidden rounded-2xl border border-border bg-card p-6 shadow-sm sm:p-8">
        <div
          className="pointer-events-none absolute inset-0 bg-linear-to-br from-primary/[0.06] via-transparent to-transparent"
          aria-hidden
        />
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0 space-y-2">
            <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Maintenance request
            </p>
            <p className="font-mono text-xs text-muted-foreground sm:text-sm">
              {ticket.ticketNumber}
            </p>
            <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              {ticket.title}
            </h1>
            {contract ? (
              <p className="max-w-lg text-sm leading-relaxed text-muted-foreground">
                <span className="font-medium text-foreground/80">Lease:</span>{" "}
                {leaseListTitle(contract)}
              </p>
            ) : null}
            {ticket.feeTypeName?.trim() ? (
              <p className="max-w-lg text-sm text-muted-foreground">
                <span className="font-medium text-foreground/80">Fee type:</span>{" "}
                {ticket.feeTypeName.trim()}
                {pctLabel != null ? (
                  <>
                    {" "}
                    · Your contract share:{" "}
                    <span className="font-medium text-foreground">{pctLabel}%</span>
                  </>
                ) : null}
              </p>
            ) : null}
          </div>
          <span
            className={`shrink-0 self-start rounded-full px-3 py-1 text-xs font-semibold ${maintenanceStatusBadgeClass(ticket.status)}`}
            role="status"
          >
            {maintenanceStatusLabel(ticket.status)}
          </span>
        </div>
      </header>

      <MaintenanceProgress status={ticket.status} />

      {ticket.status === "AWAITING_CUSTOMER_CONFIRMATION" &&
      ticket.proposedCustomerChargeThb != null ? (
        <section className="rounded-2xl border border-brass/40 bg-brass-soft p-6 shadow-sm">
          <h2 className="flex items-center gap-2 text-sm font-semibold tracking-tight text-brass-ink">
            <HandCoins className="size-4 shrink-0" aria-hidden />
            Confirm maintenance charge
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-brass-ink">
            Property management proposed a charge of{" "}
            <span className="font-semibold">
              ฿
              {ticket.proposedCustomerChargeThb.toLocaleString(undefined, {
                minimumFractionDigits: 0,
                maximumFractionDigits: 2,
              })}{" "}
              THB
            </span>
            {ticket.proposedTotalMaintenanceThb != null ? (
              <>
                {" "}
                (total job cost ฿
                {ticket.proposedTotalMaintenanceThb.toLocaleString(undefined, {
                  minimumFractionDigits: 0,
                  maximumFractionDigits: 2,
                })}{" "}
                THB)
              </>
            ) : null}
            . Confirm only if you agree to pay this amount when the invoice is issued.
          </p>
          <Button
            type="button"
            className="mt-5"
            disabled={confirmChargeMutation.isPending}
            onClick={() => setConfirmChargeOpen(true)}
          >
            I agree — confirm charge
          </Button>
          <ConfirmAlertDialog
            open={confirmChargeOpen}
            onOpenChange={setConfirmChargeOpen}
            title="Confirm maintenance charge?"
            description={`Are you sure you want to agree to pay ฿${ticket.proposedCustomerChargeThb.toLocaleString(undefined, {
              minimumFractionDigits: 0,
              maximumFractionDigits: 2,
            })} THB when the tax invoice is issued for request ${ticket.ticketNumber}? Property management will be notified and can proceed with billing.`}
            confirmLabel="Yes, I agree"
            cancelLabel="Not yet"
            pending={confirmChargeMutation.isPending}
            onConfirm={async () => {
              await confirmChargeMutation.mutateAsync();
            }}
          />
        </section>
      ) : null}

      <BookingInvoiceSection
        bookingReferenceDisplay={ticket.ticketNumber}
        invoiceReferenceLabel="Request ref."
        paidReceiptHref={appHref(
          `leases/${idStr}/maintenance/${ticket.id}/receipt`,
        )}
        invoice={invoiceQuery.data ?? null}
        invoiceLoading={invoiceQuery.isPending}
        checkoutInvoiceMutation={checkoutInvoiceMutation}
      />

      {/* Description */}
      <section className="rounded-2xl border border-border bg-card p-6 shadow-sm">
        <h2 className="flex items-center gap-2 text-sm font-semibold tracking-tight text-foreground">
          <ClipboardList className="size-4 shrink-0 text-primary" aria-hidden />
          What you reported
        </h2>
        <p className="mt-4 whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground">
          {ticket.description}
        </p>
      </section>

      {/* Timeline */}
      <section className="rounded-2xl border border-border bg-muted/20 p-6">
        <h2 className="flex items-center gap-2 text-sm font-semibold tracking-tight text-foreground">
          <Clock className="size-4 shrink-0 text-primary" aria-hidden />
          Timeline
        </h2>
        <div className="mt-5 space-y-5 border-l-2 border-primary/25 pl-5">
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Submitted
            </p>
            <p className="mt-0.5 text-sm text-foreground">
              {formatLong(ticket.submittedAt)}
            </p>
          </div>
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Last update
            </p>
            <p className="mt-0.5 text-sm text-foreground">
              {formatLong(ticket.updatedAt)}
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
