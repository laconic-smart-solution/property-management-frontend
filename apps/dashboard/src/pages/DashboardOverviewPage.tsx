import { useState } from "react";
import { EmptyState, ErrorState, Skeleton } from "@repo/ui";
import { OperationsChartBentoGrid } from "@dashboard/components/bento/OperationsChartBentoGrid";
import { DASHBOARD_TILE_CLASS, toBentoEntries } from "@dashboard/components/bento/bento-shared";
import { DashboardBookingDialog } from "@dashboard/components/DashboardBookingDialog";
import { DashboardContractDialog } from "@dashboard/components/DashboardContractDialog";
import { DashboardCustomerFilter } from "@dashboard/components/DashboardCustomerFilter";
import { DashboardDateFilter } from "@dashboard/components/DashboardDateFilter";
import { DashboardDomainCard } from "@dashboard/components/DashboardDomainCard";
import { DashboardRentalDialog } from "@dashboard/components/DashboardRentalDialog";
import { DashboardServiceDialog } from "@dashboard/components/DashboardServiceDialog";
import { ALL_CUSTOMERS_VALUE, DASHBOARD_CUSTOMERS_MOCK } from "@dashboard/shared/lib/dashboard-customers.mock";
import { formatDateRangeLabel } from "@dashboard/shared/lib/dashboard-date-range";
import { useDashboardExternalDrillDown } from "@dashboard/shared/lib/dashboard-external-drilldowns";
import { defaultDashboardFilters } from "@dashboard/shared/lib/dashboard-filters";
import { DASHBOARD_SECTIONS, groupByDashboardSection } from "@dashboard/shared/lib/dashboard-sections";
import {
  useDashboardCards,
  useDashboardCharts,
} from "@dashboard/shared/queries/dashboard.query";

function ChartsSkeleton() {
  return (
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-5">
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={`m-${i}`} className={`${DASHBOARD_TILE_CLASS} h-40`} />
        ))}
      </div>
      <div className="grid grid-cols-12 gap-5">
        <Skeleton className={`${DASHBOARD_TILE_CLASS} col-span-12 h-80 lg:col-span-6 lg:row-span-2 lg:h-auto`} />
        <Skeleton className={`${DASHBOARD_TILE_CLASS} col-span-12 h-56 lg:col-span-3`} />
        <Skeleton className={`${DASHBOARD_TILE_CLASS} col-span-12 h-56 lg:col-span-3`} />
        <Skeleton className={`${DASHBOARD_TILE_CLASS} col-span-12 h-56 lg:col-span-6`} />
        <Skeleton className={`${DASHBOARD_TILE_CLASS} col-span-12 h-56 lg:col-span-3`} />
        <Skeleton className={`${DASHBOARD_TILE_CLASS} col-span-12 h-56 lg:col-span-3`} />
        <Skeleton className={`${DASHBOARD_TILE_CLASS} col-span-12 h-56 lg:col-span-6`} />
      </div>
    </div>
  );
}

export function DashboardOverviewPage() {
  const [filters, setFilters] = useState(defaultDashboardFilters);
  const [isBookingDialogOpen, setBookingDialogOpen] = useState(false);
  const [isRentalDialogOpen, setRentalDialogOpen] = useState(false);
  const [isContractDialogOpen, setContractDialogOpen] = useState(false);
  const [isServiceDialogOpen, setServiceDialogOpen] = useState(false);
  const invoiceDrillDown = useDashboardExternalDrillDown("invoice");
  const cardsQuery = useDashboardCards(filters);
  const chartsQuery = useDashboardCharts(filters);

  const selectedCustomerName =
    filters.customerId === ALL_CUSTOMERS_VALUE
      ? "all customers"
      : (DASHBOARD_CUSTOMERS_MOCK.find((c) => c.id === filters.customerId)?.name ?? "all customers");

  const cardsBySection = groupByDashboardSection(cardsQuery.data ?? []);
  const chartsBySection = groupByDashboardSection(chartsQuery.data ?? []);

  const isLoading = cardsQuery.isLoading || chartsQuery.isLoading;
  const isError = cardsQuery.isError || chartsQuery.isError;

  const domainCardSections = DASHBOARD_SECTIONS.filter(
    (section) => (cardsBySection.get(section.id)?.length ?? 0) > 0,
  );

  const bentoEntries = toBentoEntries(
    chartsBySection,
    DASHBOARD_SECTIONS.map((section) => ({ id: section.id, meta: section })),
  );
  const hasNothing = domainCardSections.length === 0 && bentoEntries.length === 0;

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

      {isError ? (
        <ErrorState
          title="Couldn't load the dashboard"
          description="Something went wrong fetching dashboard data. Try again in a moment."
          onRetry={() => {
            cardsQuery.refetch();
            chartsQuery.refetch();
          }}
        />
      ) : isLoading ? (
        <ChartsSkeleton />
      ) : hasNothing ? (
        <EmptyState
          title="No dashboard widgets available"
          description="Nothing here yet — widgets appear once your role has permission for at least one card or chart."
        />
      ) : (
        <>
          {domainCardSections.length > 0 ? (
            <section className="space-y-3">
              <h2 className="text-sm font-semibold text-stone-900">Overview</h2>
              <div className="grid auto-rows-fr grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-5">
                {domainCardSections.map((section) => {
                  const card = (
                    <DashboardDomainCard section={section} cards={cardsBySection.get(section.id) ?? []} />
                  );
                  // Booking, Rental, Contract, and Service are wired up so
                  // far — drill-down opens the real list in a dialog. Other
                  // domains get the same treatment as they're built out one
                  // at a time. Invoice's real list lives in admin-host, not
                  // this package, so its opener comes from the external
                  // drill-down registry instead of a dialog owned here.
                  const onDrillDown =
                    section.id === "booking"
                      ? () => setBookingDialogOpen(true)
                      : section.id === "rental"
                        ? () => setRentalDialogOpen(true)
                        : section.id === "contract"
                          ? () => setContractDialogOpen(true)
                          : section.id === "service"
                            ? () => setServiceDialogOpen(true)
                            : section.id === "invoice"
                              ? (invoiceDrillDown ?? null)
                              : null;
                  if (onDrillDown) {
                    return (
                      <button
                        key={section.id}
                        type="button"
                        onClick={onDrillDown}
                        className={`${DASHBOARD_TILE_CLASS} min-h-40 text-left transition-shadow hover:shadow-md hover:ring-2 hover:ring-primary/30`}
                      >
                        {card}
                      </button>
                    );
                  }
                  return (
                    <div key={section.id} className={`${DASHBOARD_TILE_CLASS} min-h-40`}>
                      {card}
                    </div>
                  );
                })}
              </div>
            </section>
          ) : null}

          <OperationsChartBentoGrid entries={bentoEntries} />
        </>
      )}

      <DashboardBookingDialog open={isBookingDialogOpen} onOpenChange={setBookingDialogOpen} />
      <DashboardRentalDialog open={isRentalDialogOpen} onOpenChange={setRentalDialogOpen} />
      <DashboardContractDialog open={isContractDialogOpen} onOpenChange={setContractDialogOpen} />
      <DashboardServiceDialog open={isServiceDialogOpen} onOpenChange={setServiceDialogOpen} />
    </div>
  );
}
