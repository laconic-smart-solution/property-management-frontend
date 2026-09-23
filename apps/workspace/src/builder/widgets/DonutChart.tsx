import "../lib/chartjs-setup";
import { Doughnut } from "react-chartjs-2";
import type { DonutSlice } from "../mock/mockData";
import { WidgetLabel } from "./WidgetLabel";

const FALLBACK_COLORS = ["#e7ae59", "#0d9488", "#6366f1", "#f97316", "#dc2626"];

export default function DonutChart({ label, data }: { label: string; data: DonutSlice[] }) {
  const slices = Array.isArray(data) ? data : [];
  const colors = slices.map((slice, i) => slice.color ?? FALLBACK_COLORS[i % FALLBACK_COLORS.length]);

  return (
    <div className="flex h-full flex-col justify-center">
      <WidgetLabel>{label}</WidgetLabel>
      <div className="flex min-h-0 flex-1 items-center gap-3">
        <div className="relative size-16 shrink-0">
          <Doughnut
            data={{
              labels: slices.map((s) => s.label),
              datasets: [{ data: slices.map((s) => s.pct), backgroundColor: colors, borderWidth: 0 }],
            }}
            options={{
              responsive: true,
              maintainAspectRatio: false,
              cutout: "65%",
              plugins: { legend: { display: false }, tooltip: { enabled: true } },
            }}
          />
        </div>
        <div className="flex min-w-0 flex-col gap-0.5 text-[11px]">
          {slices.map((slice, i) => (
            <div key={slice.label} className="flex items-center gap-1.5">
              <span className="size-2 shrink-0 rounded-[2px]" style={{ background: colors[i] }} />
              <span className="min-w-0 flex-1 truncate">{slice.label}</span>
              <span className="font-semibold text-foreground">{slice.pct}%</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
