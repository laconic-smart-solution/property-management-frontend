import {
  ChartBentoTile,
  pickByCode,
  pickByKind,
  RemainingBentoTiles,
  type BentoChartEntry,
  type BentoSectionMeta,
} from "@dashboard/components/bento/bento-shared";

/**
 * People charts answer identity questions the overview cards don't: how the
 * directory grew, whether staff have a role, where tenants live, and how
 * access is split. Mix of active/inactive stays on the cards.
 */
export function PeopleChartBentoGrid<TSection extends BentoSectionMeta>({
  entries,
}: {
  entries: BentoChartEntry<TSection>[];
}) {
  const pool = [...entries];
  const customersAdded =
    pickByCode(pool, "dashboard.customer_added_trend") ?? pickByKind(pool, "line");
  const roleCoverage =
    pickByCode(pool, "dashboard.role_assignment_coverage") ?? pickByKind(pool, "meter");
  const tenantsByProject =
    pickByCode(pool, "dashboard.tenant_by_project") ?? pickByKind(pool, "bar");
  const staffByRole =
    pickByCode(pool, "dashboard.staff_by_role") ?? pickByKind(pool, "barlist");

  return (
    <div className="grid grid-cols-12 gap-5 lg:grid-rows-[minmax(18rem,auto)_minmax(18rem,auto)]">
      {customersAdded ? (
        <ChartBentoTile entry={customersAdded} className="col-span-12 min-h-72 lg:col-span-8" />
      ) : null}
      {roleCoverage ? (
        <ChartBentoTile entry={roleCoverage} className="col-span-12 min-h-72 lg:col-span-4" />
      ) : null}
      {tenantsByProject ? (
        <ChartBentoTile entry={tenantsByProject} className="col-span-12 min-h-80 lg:col-span-6" />
      ) : null}
      {staffByRole ? (
        <ChartBentoTile entry={staffByRole} className="col-span-12 min-h-80 lg:col-span-6" />
      ) : null}
      <RemainingBentoTiles entries={pool} />
    </div>
  );
}
