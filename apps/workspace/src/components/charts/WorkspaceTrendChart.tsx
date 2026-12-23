import type { Chart, Plugin } from "chart.js";
import { Bar, Line } from "react-chartjs-2";
import "@workspace/lib/chartjs";
import { resolveCssVar } from "@workspace/lib/resolve-css-var";
import type { WorkspaceChart } from "@workspace/shared/types/workspace-api.types";

const AXIS_GRID_COLOR = "rgba(120, 113, 108, 0.18)"; // readable on light and dark cards
const AXIS_TICK_COLOR = "#857f79";
const LABEL_INK_COLOR = "#857f79"; // readable on light and dark cards — a text token, never the series hue
const LABEL_FONT = "600 11px system-ui, -apple-system, sans-serif";

/** Keeps on-canvas labels short — "498.7K" fits the end-of-line label a
 * layout-padding guess can't safely reserve room for; a big invoice-revenue
 * value would otherwise clip against the canvas edge. */
const compactFormatter = new Intl.NumberFormat(undefined, {
  notation: "compact",
  maximumFractionDigits: 1,
});

/** Mark spec: "Lines -> value at the end," and "a label that won't fit doesn't
 * get clipped — measure first": flips to the point's left if it would overflow. */
const lineEndLabelPlugin: Plugin<"line"> = {
  id: "lineEndLabel",
  afterDatasetsDraw(chart: Chart) {
    const meta = chart.getDatasetMeta(0);
    const lastPoint = meta.data[meta.data.length - 1];
    const values = chart.data.datasets[0]?.data as number[] | undefined;
    const lastValue = values?.[values.length - 1];
    if (!lastPoint || lastValue == null) return;

    const { ctx } = chart;
    const text = compactFormatter.format(lastValue);
    ctx.save();
    ctx.fillStyle = LABEL_INK_COLOR;
    ctx.font = LABEL_FONT;
    ctx.textBaseline = "middle";

    const textWidth = ctx.measureText(text).width;
    const overflowsRight = lastPoint.x + 8 + textWidth > chart.width - 4;
    ctx.textAlign = overflowsRight ? "right" : "left";
    ctx.fillText(text, overflowsRight ? lastPoint.x - 8 : lastPoint.x + 8, lastPoint.y);
    ctx.restore();
  },
};

/** Mark spec: "Bars -> value at the tip." Every bar, since 6-ish buckets stays legible. */
const barValueLabelPlugin: Plugin<"bar"> = {
  id: "barValueLabel",
  afterDatasetsDraw(chart: Chart) {
    const meta = chart.getDatasetMeta(0);
    const values = chart.data.datasets[0]?.data as number[] | undefined;
    if (!values) return;

    const { ctx } = chart;
    ctx.save();
    ctx.fillStyle = LABEL_INK_COLOR;
    ctx.font = LABEL_FONT;
    ctx.textAlign = "center";
    ctx.textBaseline = "bottom";
    meta.data.forEach((bar, index) => {
      const value = values[index];
      if (!value) return;
      ctx.fillText(compactFormatter.format(value), bar.x, bar.y - 4);
    });
    ctx.restore();
  },
};

/** Vertical hairline on the hovered category so a month (or day) can be traced. */
const categoryTracePlugin: Plugin<"line"> = {
  id: "categoryTrace",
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

/** Line for a running trend (`*_trend`), bar for discrete period buckets (e.g. by month). */
export function WorkspaceTrendChart({ chart }: { chart: WorkspaceChart }) {
  const series = chart.series ?? [];
  const accentColor = resolveCssVar("--chart-1", "#e7ae59");
  const labels = series.map((point) => point.label);
  const values = series.map((point) => point.value);
  const isTrend = chart.permission.code.endsWith("_trend");
  const tracesByCategory = chart.permission.code.includes("invoice_revenue");

  const sharedScales = {
    x: {
      grid: { display: false },
      border: { display: false },
      ticks: { color: AXIS_TICK_COLOR, font: { size: 10 }, padding: 4, maxRotation: 0 },
    },
    y: {
      grid: { color: AXIS_GRID_COLOR },
      border: { display: false },
      ticks: { color: AXIS_TICK_COLOR, font: { size: 10 }, padding: 4, maxTicksLimit: 4 },
      beginAtZero: true,
    },
  };

  if (isTrend) {
    return (
      <div className="h-full min-h-0">
        <Line
          data={{
            labels,
            datasets: [
              {
                data: values,
                borderColor: accentColor,
                backgroundColor: "transparent",
                borderWidth: 2,
                pointRadius: 3,
                pointHoverRadius: 5,
                pointBackgroundColor: "#ffffff",
                pointBorderColor: accentColor,
                pointBorderWidth: 2,
                tension: 0.25,
                fill: false,
              },
            ],
          }}
          options={{
            responsive: true,
            maintainAspectRatio: false,
            layout: { padding: { right: tracesByCategory ? 8 : 40, top: 8, bottom: 0 } },
            interaction: { mode: "index", intersect: false },
            plugins: {
              legend: { display: false },
              tooltip: {
                enabled: tracesByCategory,
                mode: "index",
                intersect: false,
                displayColors: false,
                callbacks: {
                  title: (items) => items[0]?.label ?? "",
                  label: (item) => compactFormatter.format(Number(item.raw)),
                },
              },
            },
            scales: sharedScales,
          }}
          plugins={tracesByCategory ? [categoryTracePlugin] : [lineEndLabelPlugin]}
        />
      </div>
    );
  }

  return (
    <div className="h-full min-h-0">
      <Bar
        data={{
          labels,
          datasets: [
            {
              data: values,
              backgroundColor: accentColor,
              borderRadius: 2,
              maxBarThickness: 48,
            },
          ],
        }}
        options={{
          responsive: true,
          maintainAspectRatio: false,
          layout: { padding: { top: 14, bottom: 0 } },
          plugins: { legend: { display: false } },
          scales: sharedScales,
        }}
        plugins={[barValueLabelPlugin]}
      />
    </div>
  );
}
