import "../lib/chartjs-setup";
import { PolarArea } from "react-chartjs-2";
import type { DonutSlice } from "../mock/mockData";
import { WidgetLabel } from "./WidgetLabel";

const FALLBACK_COLORS = ["#e7ae59bb", "#0d9488bb", "#6366f1bb", "#f97316bb", "#dc2626bb"];

export default function PolarAreaChart({ label, data }: { label: string; data: DonutSlice[] }) {
  const slices = Array.isArray(data) ? data : [];
  const colors = slices.map((slice, i) => slice.color ?? FALLBACK_COLORS[i % FALLBACK_COLORS.length]);

  return (
    <div className="flex h-full flex-col">
      <WidgetLabel>{label}</WidgetLabel>
      <div className="relative min-h-0 flex-1">
        <PolarArea
          data={{
            labels: slices.map((s) => s.label),
            datasets: [{ data: slices.map((s) => s.pct), backgroundColor: colors, borderWidth: 0 }],
          }}
          options={{
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
              legend: { position: "bottom", labels: { boxWidth: 8, font: { size: 10 }, color: "#78716c" } },
              tooltip: { enabled: true },
            },
            scales: { r: { ticks: { display: false }, grid: { color: "#e7e5e4" } } },
          }}
        />
      </div>
    </div>
  );
}
