import { useState } from "react";
import { EmptyState, ErrorState, Skeleton } from "@repo/ui";
import { InventoryChartBentoGrid } from "@workspace/components/bento/InventoryChartBentoGrid";
import { WORKSPACE_TILE_CLASS, toBentoEntries } from "@workspace/components/bento/bento-shared";
import { WorkspaceDateFilter } from "@workspace/components/WorkspaceDateFilter";
import { WorkspaceDomainCard } from "@workspace/components/WorkspaceDomainCard";
import { buildWorkspaceDateRange, formatDateRangeLabel } from "@workspace/shared/lib/workspace-date-range";
import {
  useInventoryCards,
  useInventoryCharts,
} from "@workspace/shared/queries/workspace-inventory.query";
import {
  groupByInventorySection,
  INVENTORY_SECTIONS,
} from "@workspace/shared/lib/workspace-inventory-sections";

function ChartsSkeleton() {
  return (
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-2 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={`m-${i}`} className={`${WORKSPACE_TILE_CLASS} h-40`} />
        ))}
      </div>
      <div className="grid grid-cols-12 gap-5">
        <Skeleton className={`${WORKSPACE_TILE_CLASS} col-span-12 h-72 lg:col-span-5`} />
        <Skeleton className={`${WORKSPACE_TILE_CLASS} col-span-12 h-72 lg:col-span-7`} />
        <Skeleton className={`${WORKSPACE_TILE_CLASS} col-span-12 h-72 lg:col-span-6`} />
        <Skeleton className={`${WORKSPACE_TILE_CLASS} col-span-12 h-72 lg:col-span-6`} />
      </div>
    </div>
  );
}

export function WorkspaceInventoryPage() {
  const [range, setRange] = useState(() => buildWorkspaceDateRange("monthly"));
  const cardsQuery = useInventoryCards(range);
  const chartsQuery = useInventoryCharts(range);

  const cardsBySection = groupByInventorySection(cardsQuery.data ?? []);
  const chartsBySection = groupByInventorySection(chartsQuery.data ?? []);

  const isLoading = cardsQuery.isLoading || chartsQuery.isLoading;
  const isError = cardsQuery.isError || chartsQuery.isError;

  const domainCardSections = INVENTORY_SECTIONS.filter(
    (section) => (cardsBySection.get(section.id)?.length ?? 0) > 0,
  );

  const bentoEntries = toBentoEntries(
    chartsBySection,
    INVENTORY_SECTIONS.map((section) => ({ id: section.id, meta: section })),
  );
  const hasNothing = domainCardSections.length === 0 && bentoEntries.length === 0;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-[11px] text-stone-400">{formatDateRangeLabel(range)}</p>
        <WorkspaceDateFilter value={range} onChange={setRange} />
      </div>

      {isError ? (
        <ErrorState
          title="Couldn't load the inventory dashboard"
          description="Something went wrong fetching inventory data. Try again in a moment."
          onRetry={() => {
            cardsQuery.refetch();
            chartsQuery.refetch();
          }}
        />
      ) : isLoading ? (
        <ChartsSkeleton />
      ) : hasNothing ? (
        <EmptyState
          title="No inventory widgets available"
          description="Nothing here yet — widgets appear once your role has permission for at least one card or chart."
        />
      ) : (
        <>
          {domainCardSections.length > 0 ? (
            <section className="space-y-3">
              <h2 className="text-sm font-semibold text-stone-900">Overview</h2>
              <div className="grid auto-rows-fr grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
                {domainCardSections.map((section) => (
                  <div key={section.id} className={`${WORKSPACE_TILE_CLASS} min-h-40`}>
                    <WorkspaceDomainCard section={section} cards={cardsBySection.get(section.id) ?? []} />
                  </div>
                ))}
              </div>
            </section>
          ) : null}

          <InventoryChartBentoGrid entries={bentoEntries} />
        </>
      )}
    </div>
  );
}
