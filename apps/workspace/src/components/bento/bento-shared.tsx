import { WorkspaceChartWidget } from "@workspace/components/WorkspaceChartWidget";
import { chartKindFor, type WorkspaceChartKind } from "@workspace/shared/lib/workspace-chart-kind";
import type { WorkspaceChart } from "@workspace/shared/types/workspace-api.types";

export const WORKSPACE_TILE_CLASS = "overflow-hidden rounded-xl border border-stone-200 bg-white";

export type BentoChartEntry<TSection> = {
  section: TSection;
  chart: WorkspaceChart;
  kind: WorkspaceChartKind;
};

export type BentoSectionMeta = { label: string; accentVar: string };

/** Pulls the first entry of `kind` out of `pool` (mutates it) so it isn't picked again. */
export function pickByKind<TSection>(
  pool: BentoChartEntry<TSection>[],
  kind: WorkspaceChartKind,
): BentoChartEntry<TSection> | undefined {
  const index = pool.findIndex((entry) => entry.kind === kind);
  if (index === -1) return undefined;
  return pool.splice(index, 1)[0];
}

/** Prefer a named widget so each dashboard can compose by meaning, not arrival order. */
export function pickByCode<TSection>(
  pool: BentoChartEntry<TSection>[],
  code: string,
): BentoChartEntry<TSection> | undefined {
  const index = pool.findIndex((entry) => entry.chart.permission.code === code);
  if (index === -1) return undefined;
  return pool.splice(index, 1)[0];
}

export function toBentoEntries<TSection, TId extends string>(
  chartsBySection: Map<TId, WorkspaceChart[]>,
  sections: { id: TId; meta: TSection }[],
): BentoChartEntry<TSection>[] {
  return sections.flatMap(({ id, meta }) =>
    (chartsBySection.get(id) ?? []).map((chart) => ({
      section: meta,
      chart,
      kind: chartKindFor(chart),
    })),
  );
}

export function ChartBentoTile<TSection extends BentoSectionMeta>({
  entry,
  className,
}: {
  entry: BentoChartEntry<TSection>;
  className: string;
}) {
  return (
    <div className={`${WORKSPACE_TILE_CLASS} flex min-h-0 flex-col ${className}`}>
      <WorkspaceChartWidget chart={entry.chart} section={entry.section} />
    </div>
  );
}

export function RemainingBentoTiles<TSection extends BentoSectionMeta>({
  entries,
}: {
  entries: BentoChartEntry<TSection>[];
}) {
  return (
    <>
      {entries.map((entry) => (
        <ChartBentoTile
          key={entry.chart.permission.code}
          entry={entry}
          className={`col-span-12 min-h-64 ${
            entry.kind === "line" || entry.kind === "bar" ? "lg:col-span-6" : "lg:col-span-3"
          }`}
        />
      ))}
    </>
  );
}
