import "../lib/chartjs-setup";
import { Bar } from "react-chartjs-2";
import type { BarChartData } from "../mock/mockData";
import { WidgetLabel } from "./WidgetLabel";

export default function BarChartMini({ label, data }: { label: string; data: BarChartData }) {
  const values = data.values ?? [];
  const labels = data.labels ?? [];

  return (
    <div className="flex h-full flex-col">
      <WidgetLabel>{label}</WidgetLabel>
      <div className="relative min-h-0 flex-1">
        <Bar
          data={{
            labels,
            datasets: [
              {
                data: values,
                backgroundColor: "#e7ae59",
                borderRadius: 3,
                maxBarThickness: 28,
              },
            ],
          }}
          options={{
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false }, tooltip: { enabled: true } },
            scales: {
              x: { grid: { display: false }, ticks: { font: { size: 9 }, color: "#857f79" } },
              y: { display: false, beginAtZero: true },
            },
          }}
        />
      </div>
    </div>
  );
}
