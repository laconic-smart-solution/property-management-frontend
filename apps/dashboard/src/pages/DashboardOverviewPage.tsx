import { useState } from "react";
import { Link } from "react-router-dom";
import { Pencil } from "lucide-react";
import { EmptyState, ErrorState, Skeleton } from "@repo/ui";
import { ROLES } from "@dashboard/builder/DashboardBuilder";
import { hasSavedDashboardLayout, SavedDashboardLayoutView } from "@dashboard/builder/SavedDashboardLayoutView";
import { DASHBOARD_TILE_CLASS } from "@dashboard/components/bento/bento-shared";
import { DashboardBookingDialog } from "@dashboard/components/DashboardBookingDialog";
import { DashboardContractDialog } from "@dashboard/components/DashboardContractDialog";
import { DashboardCustomerFilter } from "@dashboard/components/DashboardCustomerFilter";
import { DashboardDateFilter } from "@dashboard/components/DashboardDateFilter";
import { OperationsCalendarBookings } from "@dashboard/components/operations/OperationsCalendarBookings";
import {
  hasOperationsSnapshotCards,
  OperationsSnapshotCards,
} from "@dashboard/components/operations/OperationsSnapshotCards";
import { ALL_CUSTOMERS_VALUE, DASHBOARD_CUSTOMERS_MOCK } from "@dashboard/shared/lib/dashboard-customers.mock";
import { formatDateRangeLabel } from "@dashboard/shared/lib/dashboard-date-range";
import { useDashboardExternalDrillDown } from "@dashboard/shared/lib/dashboard-external-drilldowns";
import { defaultDashboardFilters } from "@dashboard/shared/lib/dashboard-filters";
import { useDashboardCards } from "@dashboard/shared/queries/dashboard.query";

function SnapshotSkeleton() {
  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={`p-${i}`} className={`${DASHBOARD_TILE_CLASS} h-36`} />
        ))}
      </div>
      <div className="flex flex-col gap-3">
        <Skeleton className="h-5 w-48" />
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={`l-${i}`} className={`${DASHBOARD_TILE_CLASS} h-36`} />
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

export function DashboardOverviewPage() {
  const [filters, setFilters] = useState(defaultDashboardFilters);
  const [isBookingDialogOpen, setBookingDialogOpen] = useState(false);
  const [isContractDialogOpen, setContractDialogOpen] = useState(false);
  const invoiceDrillDown = useDashboardExternalDrillDown("invoice");
  const cardsQuery = useDashboardCards(filters);

  if (hasSavedDashboardLayout(BUILDER_PREVIEW_ROLE)) {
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
        <SavedDashboardLayoutView role={BUILDER_PREVIEW_ROLE} />
      </div>
    );
  }

  const selectedCustomerName =
    filters.customerId === ALL_CUSTOMERS_VALUE
      ? "all customers"
      : (DASHBOARD_CUSTOMERS_MOCK.find((c) => c.id === filters.customerId)?.name ?? "all customers");

  const cards = cardsQuery.data ?? [];
  const hasCards = hasOperationsSnapshotCards(cards);

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <p className="text-[11px] text-stone-400">
          Showing {selectedCustomerName} · {formatDateRangeLabel(filters.range)}
        </p>
        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:justify-end">
          <DashboardDateFilter
            value={filters.range}
            onChange={(range) => setFilters((f) => ({ ...f, range }))}
          />
          <DashboardCustomerFilter
            value={filters.customerId}
            onChange={(customerId) => setFilters((f) => ({ ...f, customerId }))}
          />
        </div>
      </div>

      {cardsQuery.isError ? (
        <ErrorState
          title="Couldn't load the dashboard"
          description="Something went wrong fetching dashboard data. Try again in a moment."
          onRetry={() => {
            cardsQuery.refetch();
          }}
        />
      ) : cardsQuery.isLoading ? (
        <SnapshotSkeleton />
      ) : !hasCards ? (
        <EmptyState
          title="No dashboard widgets available"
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

      <DashboardBookingDialog open={isBookingDialogOpen} onOpenChange={setBookingDialogOpen} />
      <DashboardContractDialog open={isContractDialogOpen} onOpenChange={setContractDialogOpen} />
    </div>
  );
}
