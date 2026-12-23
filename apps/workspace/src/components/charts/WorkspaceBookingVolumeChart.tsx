import { useMemo } from "react";
import type { Plugin } from "chart.js";
import { Line } from "react-chartjs-2";
import "@workspace/lib/chartjs";
import { resolveCssVar } from "@workspace/lib/resolve-css-var";
import type { WorkspaceChart } from "@workspace/shared/types/workspace-api.types";

const AXIS_TICK_COLOR = "#a8a29a";

function withAlpha(hex: string, alpha: number): string {
  if (hex.startsWith("#") && (hex.length === 7 || hex.length === 4)) {
    const full =
      hex.length === 4
        ? `#${hex[1]}${hex[1]}${hex[2]}${hex[2]}${hex[3]}${hex[3]}`
        : hex;
    const a = Math.round(alpha * 255)
      .toString(16)
      .padStart(2, "0");
    return `${full}${a}`;
  }
  return hex;
}

function gradientFillPlugin(accent: string): Plugin<"line"> {
  return {
    id: "bookingVolumeGradient",
    beforeDatasetsDraw(chart) {
      const { ctx, chartArea, data } = chart;
      const dataset = data.datasets[0];
      if (!chartArea || !dataset) return;
      const gradient = ctx.createLinearGradient(0, chartArea.top, 0, chartArea.bottom);
      gradient.addColorStop(0, withAlpha(accent, 0.38));
      gradient.addColorStop(0.7, withAlpha(accent, 0.08));
      gradient.addColorStop(1, withAlpha(accent, 0));
      dataset.backgroundColor = gradient;
    },
  };
}

function peakPointPlugin(accent: string, peakIndex: number): Plugin<"line"> {
  return {
    id: "bookingVolumePeak",
    afterDatasetsDraw(chart) {
      const meta = chart.getDatasetMeta(0);
      const point = meta.data[peakIndex];
      if (!point) return;
      const { ctx } = chart;
      ctx.save();
      ctx.beginPath();
      ctx.arc(point.x, point.y, 6, 0, Math.PI * 2);
      ctx.fillStyle = "#ffffff";
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = accent;
      ctx.stroke();
      ctx.restore();
    },
  };
}

function dayTracePlugin(): Plugin<"line"> {
  return {
    id: "bookingVolumeTrace",
    afterDraw(chart) {
      const active = chart.getActiveElements()[0];
      if (!active) return;
      const { ctx, chartArea } = chart;
      ctx.save();
      ctx.beginPath();
      ctx.strokeStyle = "#d6d3d1";
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 3]);
      ctx.moveTo(active.element.x, chartArea.top);
      ctx.lineTo(active.element.x, chartArea.bottom);
      ctx.stroke();
      ctx.restore();
    },
  };
}

/** Custom booking-volume line: gradient area, peak day called out, hover traces each day. */
export function WorkspaceBookingVolumeChart({ chart }: { chart: WorkspaceChart }) {
  const series = chart.series ?? [];
  const accent = resolveCssVar("--chart-1", "#e7ae59");
  const labels = series.map((point) => point.label);
  const values = series.map((point) => point.value);
  const peakIndex = values.reduce((best, value, index) => (value > values[best]! ? index : best), 0);
  const showPointStrip = series.length > 0 && series.length <= 8;
  const plugins = useMemo(
    () => [gradientFillPlugin(accent), peakPointPlugin(accent, peakIndex), dayTracePlugin()],
    [accent, peakIndex],
  );

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="relative min-h-0 flex-1">
        <div className="absolute inset-0">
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
            layout: { padding: { top: 10, right: 8, left: 4 } },
            interaction: { mode: "index", intersect: false },
            plugins: {
              legend: { display: false },
              tooltip: {
                enabled: true,
                mode: "index",
                intersect: false,
                displayColors: false,
                padding: 10,
                backgroundColor: "#1c1917",
                titleColor: "#e7e5e4",
                bodyColor: "#fafaf9",
                titleFont: { size: 11, weight: 500 },
                bodyFont: { size: 13, weight: 600 },
                cornerRadius: 8,
                callbacks: {
                  title: (items) => items[0]?.label ?? "",
                  label: (item) => `${Number(item.raw).toLocaleString()} bookings`,
                },
              },
            },
            scales: {
              x: {
                grid: { display: false },
                border: { display: false },
                ticks: {
                  display: !showPointStrip,
                  color: AXIS_TICK_COLOR,
                  font: { size: 10 },
                  maxRotation: 0,
                  autoSkip: true,
                },
              },
              y: {
                beginAtZero: true,
                border: { display: false },
                grid: { color: "rgba(120, 113, 108, 0.18)", drawTicks: false },
                ticks: {
                  color: AXIS_TICK_COLOR,
                  font: { size: 10 },
                  padding: 6,
                  maxTicksLimit: 4,
                },
              },
            },
          }}
          plugins={plugins}
        />
        </div>
      </div>
      {showPointStrip ? (
        <ol
          className="mt-3 grid gap-1"
          style={{ gridTemplateColumns: `repeat(${series.length}, minmax(0, 1fr))` }}
        >
          {series.map((point, index) => {
            const isPeak = index === peakIndex;
            return (
              <li
                key={`${point.label}-${index}`}
                className={`rounded-md px-1 py-1.5 text-center ${
                  isPeak ? "bg-primary text-white" : "bg-stone-50 text-stone-600"
                }`}
              >
                <p className={`text-[10px] ${isPeak ? "text-white" : "text-stone-400"}`}>
                  {point.label}
                </p>
                <p className="text-xs font-semibold tabular-nums">{point.value}</p>
              </li>
            );
          })}
        </ol>
      ) : null}
    </div>
  );
}
