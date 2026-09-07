import {
  statusRoleCssVar,
  statusRoleForLabel,
} from "@dashboard/shared/lib/dashboard-status-color";
import type { DashboardChart } from "@dashboard/shared/types/dashboard-api.types";

/** Ranked horizontal bars with room between rows. */
export function DashboardBarListChart({ chart }: { chart: DashboardChart }) {
  const breakdown = chart.breakdown ?? [];
  const max = Math.max(...breakdown.map((slice) => slice.value), 1);

  return (
    <ul className="flex flex-col gap-2.5">
      {breakdown.map((slice) => {
        const role = statusRoleForLabel(slice.label);
        const widthPercent = Math.max((slice.value / max) * 100, 3);
        return (
          <li key={slice.label} className="space-y-1">
            <div className="flex items-center justify-between gap-3 text-xs">
              <span className="min-w-0 truncate text-stone-600">{slice.label}</span>
              <span className="shrink-0 font-medium tabular-nums text-stone-900">
                {slice.value.toLocaleString()}
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-stone-100">
              <div
                className="h-full rounded-full"
                style={{
                  width: `${widthPercent}%`,
                  backgroundColor: statusRoleCssVar(role),
                }}
              />
            </div>
          </li>
        );
      })}
    </ul>
  );
}
