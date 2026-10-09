import "../lib/chartjs-setup";
import { Line } from "react-chartjs-2";
import type { BarChartData } from "../mock/mockData";
import { WidgetLabel } from "./WidgetLabel";

export default function LineChartMini({ label, data }: { label: string; data: BarChartData }) {
  const values = data.values ?? [];
  const labels = data.labels ?? [];

  return (
    <div className="flex h-full flex-col">
      <WidgetLabel>{label}</WidgetLabel>
      <div className="relative min-h-0 flex-1">
        <Line
          data={{
            labels,
            datasets: [
              {
                data: values,
                borderColor: "#0d9488",
                backgroundColor: "#0d948822",
                fill: true,
                tension: 0.35,
                pointRadius: 0,
                pointHoverRadius: 3,
                borderWidth: 2,
              },
            ],
          }}
          options={{
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false }, tooltip: { enabled: true } },
            scales: {
              x: { grid: { display: false }, ticks: { font: { size: 9 }, color: "#78716c" } },
              y: { display: false, beginAtZero: false },
            },
          }}
        />
      </div>
    </div>
  );
}
