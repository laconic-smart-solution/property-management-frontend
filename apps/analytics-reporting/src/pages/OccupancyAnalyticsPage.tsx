import { Fragment } from "react";
import { Bar } from "react-chartjs-2";
import "../lib/chartjs";
import { ChartCard } from "../components/ChartCard";
import { KpiCard } from "../components/KpiCard";
import { useAnalyticsFilters } from "../components/AnalyticsShell";
import { useBookAnalyticsOverview } from "../shared/queries/use-book-analytics-overview";
import { CHART_COLORS } from "../shared/lib/analytics.constants";
import {
  heatmapData,
  occupancyByFloorData,
  occupancyByUnitTypeData,
  vacancyRows,
} from "../shared/mock/analytics.mock";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@repo/ui";

const DAYS = Object.keys(heatmapData);

function toNumber(value: unknown, fallback = 0): number {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function getHeatmapColor(intensity: number) {
  if (intensity < 20) return "#FDF6EB";
  if (intensity < 40) return "#FAE8C8";
  if (intensity < 60) return "#E7AE59";
  if (intensity < 80) return "#CF943F";
  return "#B07D2E";
}

export function OccupancyAnalyticsPage() {
  const filters = useAnalyticsFilters();
  const { data, isLoading, error } = useBookAnalyticsOverview(
    filters.startDate,
    filters.endDate,
    filters.compareMode,
  );
  const trend = data?.revenueTrend ?? [];
  const currentOccupancy = data ? toNumber(data.kpis.occupancyRate.value) : 72;
  const occupancyChange = data ? toNumber(data.kpis.occupancyRate.change) : 5.2;
  const avgOccupancy =
    trend.length > 0
      ? trend.reduce((sum, point) => sum + toNumber(point.occupancy), 0) / trend.length
      : 68;
  const peakOccupancy =
    trend.length > 0
      ? Math.max(...trend.map((point) => toNumber(point.occupancy)))
      : 89;
  const lowestOccupancy =
    trend.length > 0
      ? Math.min(...trend.map((point) => toNumber(point.occupancy)))
      : 58;

  return (
    <div className="space-y-4 pb-8">
      <div>
        <h2 className="text-xl font-semibold text-stone-900">Occupancy</h2>
        <p className="mt-0.5 text-sm text-stone-500">
          Deep dive into space utilization trends
        </p>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard label="Current occupancy" value={currentOccupancy} unit="%" change={occupancyChange} />
        <KpiCard label="Avg occupancy" value={avgOccupancy} unit="%" change={2.9} />
        <KpiCard label="Peak occupancy" value={peakOccupancy} unit="%" />
        <KpiCard label="Lowest occupancy day" value={lowestOccupancy} unit="%" change={-1.4} changeLabel="period low" />
      </div>
      {isLoading ? <p className="text-xs text-stone-500">Loading analytics...</p> : null}
      {error ? <p className="text-xs text-red-600">{error}</p> : null}

      <div className="flex flex-wrap items-center gap-3">
        <Select defaultValue="ALL">
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="Project" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">All projects</SelectItem>
          </SelectContent>
        </Select>
        <Select defaultValue="ALL">
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="Building" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">All buildings</SelectItem>
          </SelectContent>
        </Select>
        <Select defaultValue="ALL">
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="Unit type" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">All unit types</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <ChartCard
        title="Peak occupancy times"
        subtitle="By day of week and hour"
      >
        <div className="overflow-x-auto">
          <div
            className="grid min-w-[860px] gap-px"
            style={{ gridTemplateColumns: "80px repeat(24, minmax(0, 1fr))" }}
          >
            <div />
            {Array.from({ length: 24 }, (_, h) => (
              <div key={h} className="text-center text-[9px] text-stone-400">
                {h % 3 === 0 ? h : ""}
              </div>
            ))}
            {DAYS.map((day) => (
              <Fragment key={day}>
                <div className="text-xs text-stone-600">{day}</div>
                {Array.from({ length: 24 }, (_, h) => {
                  const intensity =
                    heatmapData[day as keyof typeof heatmapData][h] ?? 0;
                  return (
                    <div
                      key={h}
                      className="aspect-square rounded-sm"
                      style={{ backgroundColor: getHeatmapColor(intensity) }}
                      title={`${day} ${h}:00 - ${intensity}% occupancy`}
                    />
                  );
                })}
              </Fragment>
            ))}
          </div>
        </div>
      </ChartCard>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <ChartCard
          title="Occupancy by unit type"
          subtitle="Current period comparison"
        >
          <div className="h-[260px]">
            <Bar
              data={{
                labels: occupancyByUnitTypeData.map((item) => item.type),
                datasets: [
                  {
                    label: "Occupied %",
                    data: occupancyByUnitTypeData.map((item) => item.occupied),
                    backgroundColor: CHART_COLORS.teal,
                    borderRadius: 4,
                  },
                ],
              }}
              options={{
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { display: false } },
                scales: {
                  x: {
                    ticks: { color: CHART_COLORS.stone500 },
                    grid: { display: false },
                  },
                  y: {
                    ticks: { color: CHART_COLORS.stone500 },
                    grid: { color: "#E7E5E4" },
                  },
                },
              }}
            />
          </div>
        </ChartCard>

        <ChartCard title="Occupancy by floor" subtitle="Selected building">
          <div className="h-[260px]">
            <Bar
              data={{
                labels: occupancyByFloorData.map((item) => item.floor),
                datasets: [
                  {
                    label: "Occupancy %",
                    data: occupancyByFloorData.map((item) => item.value),
                    backgroundColor: CHART_COLORS.gold,
                    borderRadius: 4,
                  },
                ],
              }}
              options={{
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { display: false } },
                scales: {
                  x: {
                    ticks: { color: CHART_COLORS.stone500 },
                    grid: { display: false },
                  },
                  y: {
                    ticks: { color: CHART_COLORS.stone500 },
                    grid: { color: "#E7E5E4" },
                  },
                },
              }}
            />
          </div>
        </ChartCard>
      </div>

      <ChartCard
        title="Vacancy duration"
        subtitle="Units with longest vacancy period"
      >
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-stone-100 text-left text-xs text-stone-500">
              <th className="py-2">Unit</th>
              <th>Type</th>
              <th>Vacant since</th>
              <th>Days vacant</th>
            </tr>
          </thead>
          <tbody>
            {vacancyRows.map((row) => (
              <tr
                key={row.unit}
                className="border-b border-stone-100 text-stone-700"
              >
                <td className="py-2">{row.unit}</td>
                <td>{row.type}</td>
                <td>{row.vacantSince}</td>
                <td>{row.daysVacant}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </ChartCard>
    </div>
  );
}
