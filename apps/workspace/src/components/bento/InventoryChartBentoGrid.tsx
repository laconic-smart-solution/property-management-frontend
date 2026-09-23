import {
  ChartBentoTile,
  pickByCode,
  pickByKind,
  RemainingBentoTiles,
  type BentoChartEntry,
  type BentoSectionMeta,
} from "@workspace/components/bento/bento-shared";

/**
 * Inventory charts answer questions the overview cards don't: where vacant
 * stock sits, how supply moved in the selected range, how the portfolio is
 * spread, and which hierarchy rows are incomplete. Mix/occupancy live on the
 * Units overview card — a second donut here was just the same numbers again.
 */
export function InventoryChartBentoGrid<TSection extends BentoSectionMeta>({
  entries,
}: {
  entries: BentoChartEntry<TSection>[];
}) {
  const pool = [...entries];
  const vacantByProject =
    pickByCode(pool, "dashboard.unit_vacant_by_project") ?? pickByKind(pool, "bar");
  const unitsAdded =
    pickByCode(pool, "dashboard.unit_added_trend") ?? pickByKind(pool, "line");
  const buildingsByProject =
    pickByCode(pool, "dashboard.building_count_by_project") ?? pickByKind(pool, "bar");
  const hierarchy =
    pickByCode(pool, "dashboard.building_hierarchy_health") ?? pickByKind(pool, "barlist");

  return (
    <div className="grid grid-cols-12 gap-5 lg:grid-rows-[minmax(18rem,auto)_minmax(18rem,auto)]">
      {vacantByProject ? (
        <ChartBentoTile entry={vacantByProject} className="col-span-12 min-h-72 lg:col-span-5" />
      ) : null}
      {unitsAdded ? (
        <ChartBentoTile entry={unitsAdded} className="col-span-12 min-h-72 lg:col-span-7" />
      ) : null}
      {buildingsByProject ? (
        <ChartBentoTile entry={buildingsByProject} className="col-span-12 min-h-72 lg:col-span-6" />
      ) : null}
      {hierarchy ? (
        <ChartBentoTile entry={hierarchy} className="col-span-12 min-h-72 lg:col-span-6" />
      ) : null}
      <RemainingBentoTiles entries={pool} />
    </div>
  );
}
