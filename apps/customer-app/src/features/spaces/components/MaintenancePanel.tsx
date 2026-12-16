import { useMemo, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { ChevronDown, Plus, Wrench } from "lucide-react";
import { Button, Popover, PopoverContent, PopoverTrigger, Skeleton } from "@repo/ui";
import { appHref } from "@customer-app/shared/lib/app-href";
import { useCustomerLeaseContractsPage } from "@customer-app/shared/queries/customer-lease-contract.query";
import { isInactiveCustomerLeaseStatus } from "@customer-app/features/leases/lib/customer-lease-visibility";
import {
  leaseContractHasMaintenanceEntity,
  leaseListTitle,
} from "@customer-app/features/leases/lib/lease-contract-view";
import { useMaintenanceTickets } from "@customer-app/features/maintenance/context/MaintenanceTicketsContext";
import { MaintenanceRequestRow } from "@customer-app/features/maintenance/components/MaintenanceRequestRow";
import { maintenanceIsOpen } from "@customer-app/features/maintenance/lib/maintenance-display";

type TicketFilter = "all" | "open" | "resolved";

const FILTERS: { value: TicketFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "open", label: "Open" },
  { value: "resolved", label: "Resolved" },
];

/** My Spaces → Maintenance tab: every request across all leases + "New request". */
export function MaintenancePanel() {
  const [filter, setFilter] = useState<TicketFilter>("all");
  const { tickets, loading } = useMaintenanceTickets();
  const leaseQ = useCustomerLeaseContractsPage(1, 50);

  const maintainable = useMemo(
    () =>
      (leaseQ.data?.data ?? []).filter(
        (c) =>
          c.id != null &&
          leaseContractHasMaintenanceEntity(c) &&
          !isInactiveCustomerLeaseStatus(c.status),
      ),
    [leaseQ.data],
  );

  const sorted = useMemo(
    () =>
      [...tickets].sort(
        (a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime(),
      ),
    [tickets],
  );
  const visible = sorted.filter((t) =>
    filter === "all" ? true : filter === "open" ? maintenanceIsOpen(t.status) : !maintenanceIsOpen(t.status),
  );
  const actionNeeded = tickets.filter((t) => t.status === "AWAITING_CUSTOMER_CONFIRMATION").length;

  const newRequestHref = (id: number | string) => appHref(`leases/${id}/maintenance/new`);

  let newRequestControl: ReactNode = null;
  if (maintainable.length === 1) {
    newRequestControl = (
      <Button asChild className="gap-2">
        <Link to={newRequestHref(maintainable[0]!.id as number)}>
          <Plus className="size-4" aria-hidden />
          New request
        </Link>
      </Button>
    );
  } else if (maintainable.length > 1) {
    newRequestControl = (
      <Popover>
        <PopoverTrigger asChild>
          <Button className="gap-2">
            <Plus className="size-4" aria-hidden />
            New request
            <ChevronDown className="size-4 opacity-70" aria-hidden />
          </Button>
        </PopoverTrigger>
        <PopoverContent align="end" className="w-80 p-2">
          <p className="px-2 pb-1.5 pt-1 text-xs font-medium text-muted-foreground">
            Which space is this for?
          </p>
          <ul className="space-y-0.5">
            {maintainable.map((c) => (
              <li key={c.id}>
                <Link
                  to={newRequestHref(c.id as number)}
                  className="block rounded-md px-2 py-2 text-sm text-foreground transition-colors hover:bg-accent"
                >
                  {leaseListTitle(c)}
                </Link>
              </li>
            ))}
          </ul>
        </PopoverContent>
      </Popover>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter requests">
          {FILTERS.map((f) => (
            <Button
              key={f.value}
              type="button"
              size="sm"
              variant={filter === f.value ? "default" : "outline"}
              className="rounded-full"
              onClick={() => setFilter(f.value)}
            >
              {f.label}
            </Button>
          ))}
        </div>
        {newRequestControl}
      </div>

      {actionNeeded > 0 ? (
        <p className="rounded-xl border border-brass/40 bg-brass-soft px-4 py-3 text-sm font-medium text-brass-ink">
          {actionNeeded === 1
            ? "1 request needs your confirmation of a proposed charge."
            : `${actionNeeded} requests need your confirmation of a proposed charge.`}
        </p>
      ) : null}

      {loading && tickets.length === 0 ? (
        <div className="space-y-3">
          <Skeleton className="h-24 w-full rounded-2xl" />
          <Skeleton className="h-24 w-full rounded-2xl" />
        </div>
      ) : visible.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-card px-6 py-12 text-center">
          <Wrench className="mx-auto size-9 text-muted-foreground/60" aria-hidden />
          <p className="mt-3 text-sm font-medium text-foreground">
            {tickets.length === 0 ? "No maintenance requests yet" : "No requests match this filter"}
          </p>
          <p className="mx-auto mt-1 max-w-sm text-xs text-muted-foreground">
            {maintainable.length > 0
              ? "Something needs fixing? Send a request and track it here."
              : "Maintenance requests are available once a service agreement is linked to your space."}
          </p>
        </div>
      ) : (
        <ul className="space-y-3">
          {visible.map((t) => (
            <li key={t.id}>
              <MaintenanceRequestRow
                ticket={t}
                showLease
                href={appHref(`leases/${t.leaseId}/maintenance/${t.id}`)}
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
