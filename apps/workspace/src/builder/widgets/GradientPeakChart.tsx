import { useMemo } from "react";
import type { Plugin } from "chart.js";
import { Line } from "react-chartjs-2";
import "../lib/chartjs-setup";

// Shared chart body for any "count over time" trend that should look like
// the real Operations dashboard's booking-volume chart (gradient-fill area,
// peak point called out, per-point strip legend below when there are few
// enough points) — used by Booking Volume and Request Trend. Currency
// trends use the plainer line + category-trace style instead (see
// RevenueTrendChart/OccupancyTrendChart) — each family keeps its own look.
function withAlpha(hex: string, alpha: number): string {
  const a = Math.round(alpha * 255)
    .toString(16)
    .padStart(2, "0");
  return `${hex}${a}`;
}

function gradientFillPlugin(accent: string): Plugin<"line"> {
  return {
    id: "gradientPeakFill",
    beforeDatasetsDraw(chart) {
      const { ctx, chartArea, data } = chart;
      const dataset = data.datasets[0];
      if (!chartArea || !dataset) return;
      const gradient = ctx.createLinearGradient(0, chartArea.top, 0, chartArea.bottom);
      gradient.addColorStop(0, withAlpha(accent, 0.35));
      gradient.addColorStop(0.7, withAlpha(accent, 0.06));
      gradient.addColorStop(1, withAlpha(accent, 0));
      dataset.backgroundColor = gradient;
    },
  };
}

function peakPointPlugin(accent: string, peakIndex: number): Plugin<"line"> {
  return {
    id: "gradientPeakPoint",
    afterDatasetsDraw(chart) {
      const meta = chart.getDatasetMeta(0);
      const point = meta.data[peakIndex];
      if (!point) return;
      const { ctx } = chart;
      ctx.save();
      ctx.beginPath();
      ctx.arc(point.x, point.y, 4, 0, Math.PI * 2);
      ctx.fillStyle = "#ffffff";
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = accent;
      ctx.stroke();
      ctx.restore();
    },
  };
}

export function GradientPeakChart({
  series,
  accent = "#e7ae59",
  valueSuffix,
}: {
  series: { label: string; value: number }[];
  accent?: string;
  /** Appended after the raw number in the tooltip, e.g. "bookings" or "requests". */
  valueSuffix: string;
}) {
  const labels = series.map((point) => point.label);
  const values = series.map((point) => point.value);
  const peakIndex = values.reduce((best, value, i) => (value > (values[best] ?? -Infinity) ? i : best), 0);
  const showPointStrip = series.length > 0 && series.length <= 8;
  const plugins = useMemo(() => [gradientFillPlugin(accent), peakPointPlugin(accent, peakIndex)], [accent, peakIndex]);

  return (
    <>
      <div className="relative min-h-0 flex-1">
        <Line
          data={{
            labels,
            datasets: [
              {
                data: values,
                borderColor: accent,
                borderWidth: 2.5,
                pointRadius: 0,
                pointHoverRadius: 5,
                pointHoverBackgroundColor: "#ffffff",
                pointHoverBorderColor: accent,
                pointHoverBorderWidth: 2,
                tension: 0.4,
                fill: true,
              },
            ],
          }}
          options={{
            responsive: true,
            maintainAspectRatio: false,
            layout: { padding: { top: 8, right: 6, left: 2 } },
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
                  label: (item) => `${Number(item.raw).toLocaleString()} ${valueSuffix}`,
                },
              },
            },
            scales: {
              x: {
                grid: { display: false },
                border: { display: false },
                ticks: { display: !showPointStrip, color: "#78716c", font: { size: 9 }, maxRotation: 0 },
              },
              y: { display: false, beginAtZero: true },
            },
          }}
          plugins={plugins}
        />
      </div>
      {showPointStrip ? (
        <ol className="mt-2 grid shrink-0 gap-1" style={{ gridTemplateColumns: `repeat(${series.length}, minmax(0, 1fr))` }}>
          {series.map((point, index) => {
            const isPeak = index === peakIndex;
            return (
              <li
                key={`${point.label}-${index}`}
                className={`rounded-md px-1 py-1 text-center ${
                  isPeak ? "bg-primary text-primary-foreground" : "bg-muted text-foreground"
                }`}
              >
                <p className={`text-[9px] ${isPeak ? "text-primary-foreground/80" : "text-muted-foreground"}`}>
                  {point.label}
                </p>
                <p className="text-[11px] font-semibold tabular-nums">{point.value}</p>
              </li>
            );
          })}
        </ol>
      ) : null}
    </>
  );
}
