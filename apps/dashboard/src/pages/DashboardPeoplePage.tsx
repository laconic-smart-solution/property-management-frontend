import { useState } from "react";
import { EmptyState, ErrorState, Skeleton } from "@repo/ui";
import { PeopleChartBentoGrid } from "@dashboard/components/bento/PeopleChartBentoGrid";
import { DASHBOARD_TILE_CLASS, toBentoEntries } from "@dashboard/components/bento/bento-shared";
import { DashboardDateFilter } from "@dashboard/components/DashboardDateFilter";
import { DashboardDomainCard } from "@dashboard/components/DashboardDomainCard";
import { buildDashboardDateRange, formatDateRangeLabel } from "@dashboard/shared/lib/dashboard-date-range";
import {
  groupByPeopleSection,
  PEOPLE_SECTIONS,
} from "@dashboard/shared/lib/dashboard-people-sections";
import { usePeopleCards, usePeopleCharts } from "@dashboard/shared/queries/dashboard-people.query";

function ChartsSkeleton() {
  return (
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-2 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={`m-${i}`} className={`${DASHBOARD_TILE_CLASS} h-40`} />
        ))}
      </div>
      <div className="grid grid-cols-12 gap-5">
        <Skeleton className={`${DASHBOARD_TILE_CLASS} col-span-12 h-72 lg:col-span-8`} />
        <Skeleton className={`${DASHBOARD_TILE_CLASS} col-span-12 h-72 lg:col-span-4`} />
        <Skeleton className={`${DASHBOARD_TILE_CLASS} col-span-12 h-80 lg:col-span-6`} />
        <Skeleton className={`${DASHBOARD_TILE_CLASS} col-span-12 h-80 lg:col-span-6`} />
      </div>
    </div>
  );
}

export function DashboardPeoplePage() {
  const [range, setRange] = useState(() => buildDashboardDateRange("monthly"));
  const cardsQuery = usePeopleCards(range);
  const chartsQuery = usePeopleCharts(range);

  const cardsBySection = groupByPeopleSection(cardsQuery.data ?? []);
  const chartsBySection = groupByPeopleSection(chartsQuery.data ?? []);

  const isLoading = cardsQuery.isLoading || chartsQuery.isLoading;
  const isError = cardsQuery.isError || chartsQuery.isError;

  const domainCardSections = PEOPLE_SECTIONS.filter(
    (section) => (cardsBySection.get(section.id)?.length ?? 0) > 0,
  );

  const bentoEntries = toBentoEntries(
    chartsBySection,
    PEOPLE_SECTIONS.map((section) => ({ id: section.id, meta: section })),
  );
  const hasNothing = domainCardSections.length === 0 && bentoEntries.length === 0;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-[11px] text-stone-400">{formatDateRangeLabel(range)}</p>
        <DashboardDateFilter value={range} onChange={setRange} />
      </div>

      {isError ? (
        <ErrorState
          title="Couldn't load the people dashboard"
          description="Something went wrong fetching directory data. Try again in a moment."
          onRetry={() => {
            cardsQuery.refetch();
            chartsQuery.refetch();
          }}
        />
      ) : isLoading ? (
        <ChartsSkeleton />
      ) : hasNothing ? (
        <EmptyState
          title="No people widgets available"
          description="Nothing here yet — widgets appear once your role has permission for at least one card or chart."
        />
      ) : (
        <>
          {domainCardSections.length > 0 ? (
            <section className="space-y-3">
              <h2 className="text-sm font-semibold text-stone-900">Overview</h2>
              <div className="grid auto-rows-fr grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
                {domainCardSections.map((section) => (
                  <div key={section.id} className={`${DASHBOARD_TILE_CLASS} min-h-40`}>
                    <DashboardDomainCard section={section} cards={cardsBySection.get(section.id) ?? []} />
                  </div>
                ))}
              </div>
            </section>
          ) : null}

          <PeopleChartBentoGrid entries={bentoEntries} />
        </>
      )}
    </div>
  );
}
