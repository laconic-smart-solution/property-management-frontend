import { Doughnut } from "react-chartjs-2";
import "@workspace/lib/chartjs";
import {
  statusRoleCssVar,
  statusRoleForLabel,
  statusRoleResolvedColor,
} from "@workspace/shared/lib/workspace-status-color";
import type { WorkspaceChart } from "@workspace/shared/types/workspace-api.types";

/**
 * A single ratio against its total — fill carries the ratio's color, the track
 * is the same hue at low opacity so the ring reads as one measurement.
 */
export function WorkspaceMeterChart({ chart }: { chart: WorkspaceChart }) {
  const breakdown = chart.breakdown ?? [];
  const total = breakdown.reduce((sum, slice) => sum + slice.value, 0);
  const highlighted =
    breakdown.find((slice) => statusRoleForLabel(slice.label) === "good") ??
    breakdown[0];
  const role = statusRoleForLabel(highlighted?.label ?? "");
  const fillColor = statusRoleResolvedColor(role);
  const percent = total > 0 ? Math.round(((highlighted?.value ?? 0) / total) * 100) : 0;

  return (
    <div className="flex h-full min-h-0 items-center gap-5">
      <div className="relative size-28 shrink-0">
        <Doughnut
          data={{
            labels: [highlighted?.label ?? "", "Remainder"],
            datasets: [
              {
                data: [highlighted?.value ?? 0, Math.max(total - (highlighted?.value ?? 0), 0)],
                backgroundColor: [fillColor, `${fillColor}22`],
                borderWidth: 0,
              },
            ],
          }}
          options={{
            responsive: true,
            maintainAspectRatio: false,
            rotation: -90,
            circumference: 360,
            cutout: "72%",
            plugins: { legend: { display: false }, tooltip: { enabled: false } },
          }}
        />
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-xl font-semibold text-stone-900">{percent}%</span>
        </div>
      </div>
      <ul className="min-w-0 flex-1 space-y-2.5">
        {breakdown.map((slice) => (
          <li key={slice.label} className="flex items-center justify-between gap-3 text-xs">
            <span className="flex min-w-0 items-center gap-2 text-stone-600">
              <span
                className="size-2 shrink-0 rounded-full"
                style={{ backgroundColor: statusRoleCssVar(statusRoleForLabel(slice.label)) }}
              />
              <span className="truncate">{slice.label}</span>
            </span>
            <span className="font-medium tabular-nums text-stone-900">
              {slice.value.toLocaleString()}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
