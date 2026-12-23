import { useMemo } from "react";
import type { Plugin } from "chart.js";
import { Line } from "react-chartjs-2";
import "../lib/chartjs-setup";

// Shared chart body for the real Operations dashboard's "plain trend" style
// (apps/workspace/src/components/charts/WorkspaceTrendChart.tsx, `isTrend`
// branch): visible points, no fill, a dashed vertical hairline tracing
// whichever category is hovered. Used for rate/currency trends (Revenue
// Trend, Occupancy Trend) — count trends use GradientPeakChart instead, so
// each chart family keeps its own real-app identity.
function categoryTracePlugin(): Plugin<"line"> {
  return {
    id: "plainTraceHairline",
    afterDraw(chart) {
      const active = chart.getActiveElements()[0];
      if (!active) return;
      const { ctx, chartArea } = chart;
      ctx.save();
      ctx.beginPath();
      ctx.strokeStyle = "#a8a29a";
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 3]);
      ctx.moveTo(active.element.x, chartArea.top);
      ctx.lineTo(active.element.x, chartArea.bottom);
      ctx.stroke();
      ctx.restore();
    },
  };
}

export function PlainTraceChart({
  series,
  accent = "#e7ae59",
  formatValue,
  formatTick = formatValue,
}: {
  series: { label: string; value: number }[];
  accent?: string;
  /** Tooltip body text for a point, e.g. "฿1,240,000" or "83%". */
  formatValue: (value: number) => string;
  /** Y-axis tick text; defaults to the same formatter as the tooltip. */
  formatTick?: (value: number) => string;
}) {
  const labels = series.map((point) => point.label);
  const values = series.map((point) => point.value);
  const plugins = useMemo(() => [categoryTracePlugin()], []);

  return (
    <div className="relative min-h-0 flex-1">
      <Line
        data={{
          labels,
          datasets: [
            {
              data: values,
              borderColor: accent,
              backgroundColor: "transparent",
              borderWidth: 2,
              pointRadius: 3,
              pointHoverRadius: 5,
              pointBackgroundColor: "#ffffff",
              pointBorderColor: accent,
              pointBorderWidth: 2,
              tension: 0.25,
              fill: false,
            },
          ],
        }}
        options={{
          responsive: true,
          maintainAspectRatio: false,
          layout: { padding: { top: 8, right: 8 } },
          interaction: { mode: "index", intersect: false },
          plugins: {
            legend: { display: false },
            tooltip: {
              enabled: true,
              mode: "index",
              intersect: false,
              displayColors: false,
              padding: 8,
              backgroundColor: "#1c1917",
              titleColor: "#e7e5e4",
              bodyColor: "#fafaf9",
              titleFont: { size: 10, weight: 500 },
              bodyFont: { size: 12, weight: 600 },
              cornerRadius: 8,
              callbacks: {
                title: (items) => items[0]?.label ?? "",
                label: (item) => formatValue(Number(item.raw)),
              },
            },
          },
          scales: {
            x: {
              grid: { display: false },
              border: { display: false },
              ticks: { color: "#857f79", font: { size: 9 }, maxRotation: 0 },
            },
            y: {
              grid: { color: "rgba(120, 113, 108, 0.18)" },
              border: { display: false },
              ticks: {
                color: "#857f79",
                font: { size: 9 },
                maxTicksLimit: 4,
                callback: (value) => formatTick(Number(value)),
              },
              beginAtZero: true,
            },
          },
        }}
        plugins={plugins}
      />
    </div>
  );
}
