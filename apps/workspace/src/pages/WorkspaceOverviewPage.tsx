import { useState } from "react";
import { Link } from "react-router-dom";
import { Pencil } from "lucide-react";
import { EmptyState, ErrorState, Skeleton } from "@repo/ui";
import { ROLES } from "@workspace/builder/WorkspaceBuilder";
import { hasSavedWorkspaceLayout, SavedWorkspaceLayoutView } from "@workspace/builder/SavedWorkspaceLayoutView";
import { WORKSPACE_TILE_CLASS } from "@workspace/components/bento/bento-shared";
import { WorkspaceBookingDialog } from "@workspace/components/WorkspaceBookingDialog";
import { WorkspaceContractDialog } from "@workspace/components/WorkspaceContractDialog";
import { WorkspaceCustomerFilter } from "@workspace/components/WorkspaceCustomerFilter";
import { WorkspaceDateFilter } from "@workspace/components/WorkspaceDateFilter";
import { OperationsCalendarBookings } from "@workspace/components/operations/OperationsCalendarBookings";
import {
  hasOperationsSnapshotCards,
  OperationsSnapshotCards,
} from "@workspace/components/operations/OperationsSnapshotCards";
import { ALL_CUSTOMERS_VALUE, WORKSPACE_CUSTOMERS_MOCK } from "@workspace/shared/lib/workspace-customers.mock";
import { formatDateRangeLabel } from "@workspace/shared/lib/workspace-date-range";
import { useWorkspaceExternalDrillDown } from "@workspace/shared/lib/workspace-external-drilldowns";
import { defaultWorkspaceFilters } from "@workspace/shared/lib/workspace-filters";
import { useWorkspaceCards } from "@workspace/shared/queries/workspace.query";

function SnapshotSkeleton() {
  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={`p-${i}`} className={`${WORKSPACE_TILE_CLASS} h-36`} />
        ))}
      </div>
      <div className="flex flex-col gap-3">
        <Skeleton className="h-5 w-48" />
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={`l-${i}`} className={`${WORKSPACE_TILE_CLASS} h-36`} />
          ))}
        </div>
      </div>
    </div>
  );
}

// No real auth-role wiring into the builder yet (its role switcher is just
// local component state), so this falls back to whichever role a saved
// layout was most commonly built for — the builder's own default role.
const BUILDER_PREVIEW_ROLE = ROLES[0]!;

export function WorkspaceOverviewPage() {
  const [filters, setFilters] = useState(defaultWorkspaceFilters);
  const [isBookingDialogOpen, setBookingDialogOpen] = useState(false);
  const [isContractDialogOpen, setContractDialogOpen] = useState(false);
  const invoiceDrillDown = useWorkspaceExternalDrillDown("invoice");
  const cardsQuery = useWorkspaceCards(filters);

  if (hasSavedWorkspaceLayout(BUILDER_PREVIEW_ROLE)) {
    return (
      <div className="flex flex-col gap-4">
        <div className="flex items-center justify-between gap-3 rounded-lg border border-dashed border-border bg-muted/40 px-3 py-2">
          <p className="text-[11px] text-muted-foreground">
            Showing your custom dashboard layout for <span className="font-medium text-foreground">{BUILDER_PREVIEW_ROLE}</span>.
          </p>
          <Link
            to="builder"
            className="flex shrink-0 items-center gap-1 text-[11px] font-medium text-primary hover:underline"
          >
            <Pencil className="size-3" /> Edit layout
          </Link>
        </div>
        <SavedWorkspaceLayoutView role={BUILDER_PREVIEW_ROLE} />
      </div>
    );
  }

  const selectedCustomerName =
    filters.customerId === ALL_CUSTOMERS_VALUE
      ? "all customers"
      : (WORKSPACE_CUSTOMERS_MOCK.find((c) => c.id === filters.customerId)?.name ?? "all customers");

  const cards = cardsQuery.data ?? [];
  const hasCards = hasOperationsSnapshotCards(cards);

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <p className="text-[11px] text-stone-400">
          Showing {selectedCustomerName} · {formatDateRangeLabel(filters.range)}
        </p>
        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:justify-end">
          <WorkspaceDateFilter
            value={filters.range}
            onChange={(range) => setFilters((f) => ({ ...f, range }))}
          />
          <WorkspaceCustomerFilter
            value={filters.customerId}
            onChange={(customerId) => setFilters((f) => ({ ...f, customerId }))}
          />
        </div>
      </div>

      {cardsQuery.isError ? (
        <ErrorState
          title="Couldn't load your workspace"
          description="Something went wrong fetching workspace data. Try again in a moment."
          onRetry={() => {
            cardsQuery.refetch();
          }}
        />
      ) : cardsQuery.isLoading ? (
        <SnapshotSkeleton />
      ) : !hasCards ? (
        <EmptyState
          title="No workspace widgets available"
          description="Nothing here yet — widgets appear once your role has permission for at least one card."
        />
      ) : (
        <OperationsSnapshotCards
          cards={cards}
          onOpen={(target) => {
            if (target === "booking") setBookingDialogOpen(true);
            else if (target === "contract") setContractDialogOpen(true);
            else if (target === "invoice") invoiceDrillDown?.();
          }}
        />
      )}

      <OperationsCalendarBookings
        customerId={filters.customerId}
        onViewAll={() => setBookingDialogOpen(true)}
      />

      <WorkspaceBookingDialog open={isBookingDialogOpen} onOpenChange={setBookingDialogOpen} />
      <WorkspaceContractDialog open={isContractDialogOpen} onOpenChange={setContractDialogOpen} />
    </div>
  );
}
