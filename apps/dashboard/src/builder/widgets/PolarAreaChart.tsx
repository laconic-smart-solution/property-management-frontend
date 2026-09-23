import "../lib/chartjs-setup";
import { Pie } from "react-chartjs-2";
import type { DonutSlice } from "../mock/mockData";
import { WidgetLabel } from "./WidgetLabel";

const BG_COLORS = [
  "rgba(231, 174, 89, 0.45)", // Rental (Amber)
  "rgba(13, 148, 136, 0.45)", // Service (Teal)
  "rgba(99, 102, 241, 0.45)", // Other (Indigo)
  "rgba(249, 115, 22, 0.45)",
  "rgba(239, 68, 68, 0.45)",
  "rgba(59, 130, 246, 0.45)",
];

const BORDER_COLORS = [
  "rgba(231, 174, 89, 1)",
  "rgba(13, 148, 136, 1)",
  "rgba(99, 102, 241, 1)",
  "rgba(249, 115, 22, 1)",
  "rgba(239, 68, 68, 1)",
  "rgba(59, 130, 246, 1)",
];

export default function PolarAreaChart({ label, data }: { label: string; data: DonutSlice[] }) {
  const slices = Array.isArray(data) ? data : [];
  const backgroundColors = slices.map((slice, i) => (slice.color ? `${slice.color}77` : BG_COLORS[i % BG_COLORS.length]));
  const borderColors = slices.map((slice, i) => slice.color ?? BORDER_COLORS[i % BORDER_COLORS.length]);

  return (
    <div className="flex h-full min-h-0 flex-col">
      <WidgetLabel>{label}</WidgetLabel>
      <div className="relative min-h-0 flex-1 py-1">
        <Pie
          data={{
            labels: slices.map((s) => s.label),
            datasets: [
              {
                data: slices.map((s) => s.pct),
                backgroundColor: backgroundColors,
                borderColor: borderColors,
                borderWidth: 1,
              },
            ],
          }}
          options={{
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
              legend: {
                position: "top",
                labels: {
                  boxWidth: 24,
                  boxHeight: 12,
                  font: { size: 10 },
                  padding: 8,
                  color: "#78716c",
                  usePointStyle: false,
                },
              },
              tooltip: {
                enabled: true,
                callbacks: {
                  label: (item) => {
                    const slice = slices[item.dataIndex];
                    return slice ? ` ${slice.label}: ${slice.pct}%` : "";
                  },
                },
              },
            },
          }}
        />
      </div>
    </div>
  );
}


