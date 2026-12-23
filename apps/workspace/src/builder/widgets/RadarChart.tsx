import "../lib/chartjs-setup";
import { Radar } from "react-chartjs-2";
import type { DonutSlice } from "../mock/mockData";
import { WidgetLabel } from "./WidgetLabel";

export default function RadarChart({ label, data }: { label: string; data: DonutSlice[] }) {
  const slices = Array.isArray(data) ? data : [];

  return (
    <div className="flex h-full flex-col">
      <WidgetLabel>{label}</WidgetLabel>
      <div className="relative min-h-0 flex-1">
        <Radar
          data={{
            labels: slices.map((s) => s.label),
            datasets: [
              {
                label,
                data: slices.map((s) => s.pct),
                borderColor: "#e7ae59",
                backgroundColor: "#e7ae5933",
                pointBackgroundColor: "#e7ae59",
                pointRadius: 3,
                borderWidth: 2,
              },
            ],
          }}
          options={{
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false }, tooltip: { enabled: true } },
            scales: {
              r: {
                ticks: { display: false },
                grid: { color: "rgba(120, 113, 108, 0.18)" },
                angleLines: { color: "rgba(120, 113, 108, 0.18)" },
                pointLabels: { font: { size: 10 }, color: "#857f79" },
              },
            },
          }}
        />
      </div>
    </div>
  );
}
