import { Doughnut } from "react-chartjs-2";
import "@workspace/lib/chartjs";
import { resolveCssVar } from "@workspace/lib/resolve-css-var";
import {
  statusRoleCssVar,
  statusRoleForLabel,
  statusRoleResolvedColor,
} from "@workspace/shared/lib/workspace-status-color";
import type { WorkspaceChart } from "@workspace/shared/types/workspace-api.types";

/** Part-to-whole for a small breakdown — fixed ring so the legend never collides. */
export function WorkspaceDonutChart({ chart }: { chart: WorkspaceChart }) {
  const breakdown = chart.breakdown ?? [];
  const roles = breakdown.map((slice) => statusRoleForLabel(slice.label));
  const colors = roles.map(statusRoleResolvedColor);
  const total = breakdown.reduce((sum, slice) => sum + slice.value, 0);

  return (
    <div className="flex h-full min-h-0 items-center gap-5">
      <div className="relative size-28 shrink-0">
        <Doughnut
          data={{
            labels: breakdown.map((slice) => slice.label),
            datasets: [
              {
                data: breakdown.map((slice) => slice.value),
                backgroundColor: colors,
                borderColor: resolveCssVar("--card", "#ffffff"),
                borderWidth: 2,
              },
            ],
          }}
          options={{
            responsive: true,
            maintainAspectRatio: false,
            cutout: "68%",
            plugins: { legend: { display: false } },
          }}
        />
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-lg font-semibold text-stone-900">{total.toLocaleString()}</span>
          <span className="text-[10px] text-stone-400">total</span>
        </div>
      </div>
      <ul className="min-w-0 flex-1 space-y-2.5">
        {breakdown.map((slice, i) => (
          <li key={slice.label} className="flex items-start justify-between gap-3 text-xs">
            <span className="flex min-w-0 items-start gap-2 text-stone-600">
              <span
                className="mt-0.5 size-2 shrink-0 rounded-full"
                style={{ backgroundColor: statusRoleCssVar(roles[i]) }}
              />
              <span className="leading-snug break-words">{slice.label}</span>
            </span>
            <span className="shrink-0 font-medium tabular-nums text-stone-900">
              {slice.value.toLocaleString()}
              <span className="ml-1 font-normal text-stone-400">
                ({total > 0 ? Math.round((slice.value / total) * 100) : 0}%)
              </span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
