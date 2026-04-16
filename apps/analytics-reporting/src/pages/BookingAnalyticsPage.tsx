import { Bar, Doughnut } from "react-chartjs-2";
import "../lib/chartjs";
import { ChartCard } from "../components/ChartCard";
import { KpiCard } from "../components/KpiCard";
import { useAnalyticsFilters } from "../components/AnalyticsShell";
import { useBookAnalyticsOverview } from "../shared/queries/use-book-analytics-overview";
import { CHART_COLORS } from "../shared/lib/analytics.constants";
import {
  bookingSourceData,
  bookingVolumeData,
  topCustomers,
} from "../shared/mock/analytics.mock";

function toNumber(value: unknown, fallback = 0): number {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

export function BookingAnalyticsPage() {
  const filters = useAnalyticsFilters();
  const { data, isLoading, error } = useBookAnalyticsOverview(
    filters.startDate,
    filters.endDate,
    filters.compareMode,
  );
  const trend = data?.revenueTrend ?? [];
  const sourceData = data?.bookingSources ?? bookingSourceData;
  const totalBookings = data
    ? toNumber(data.kpis.totalBookings.value)
    : bookingSourceData.reduce((sum, item) => sum + item.value, 0);
  const cancellationRate =
    trend.length > 0
      ? (trend.filter((item) => toNumber(item.bookings) <= 0).length / trend.length) * 100
      : 8;

  return (
    <div className="space-y-4 pb-8">
      <div>
        <h2 className="text-xl font-semibold text-stone-900">Bookings</h2>
        <p className="mt-0.5 text-sm text-stone-500">Patterns in how customers book</p>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard label="Total bookings" value={totalBookings} change={data ? toNumber(data.kpis.totalBookings.change) : 18.1} />
        <KpiCard label="Avg duration" value={3.2} unit="days" change={1.4} />
        <KpiCard label="Cancellation rate" value={cancellationRate} unit="%" change={-1.1} />
        <KpiCard label="Repeat rate" value={64} unit="%" change={4.7} />
      </div>
      {isLoading ? <p className="text-xs text-stone-500">Loading analytics...</p> : null}
      {error ? <p className="text-xs text-red-600">{error}</p> : null}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <ChartCard title="Booking volume" subtitle="Daily booking counts">
          <div className="h-[260px]">
            <Bar
              data={{
                labels:
                  trend.length > 0
                    ? trend.map((item) => item.date.slice(5))
                    : bookingVolumeData.map((item) => item.label),
                datasets: [
                  {
                    label: "Bookings",
                    data:
                      trend.length > 0
                        ? trend.map((item) => toNumber(item.bookings))
                        : bookingVolumeData.map((item) => item.value),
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
                  x: { ticks: { color: CHART_COLORS.stone500 }, grid: { display: false } },
                  y: { ticks: { color: CHART_COLORS.stone500 }, grid: { color: "#E7E5E4" } },
                },
              }}
            />
          </div>
        </ChartCard>

        <ChartCard title="Booking source breakdown" subtitle="Direct vs online vs agent">
          <div className="h-[260px]">
            <Doughnut
              data={{
                labels: sourceData.map((entry) => entry.source),
                datasets: [
                  {
                    data: sourceData.map((entry) => toNumber(entry.value)),
                    backgroundColor: sourceData.map(
                      (_, index) => CHART_COLORS.series[index % CHART_COLORS.series.length],
                    ),
                    borderWidth: 0,
                  },
                ],
              }}
              options={{ responsive: true, maintainAspectRatio: false, plugins: { legend: { position: "bottom" } } }}
            />
          </div>
        </ChartCard>
      </div>

      <ChartCard title="Top customers" subtitle="High-frequency and high-value customers">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-stone-100 text-left text-xs text-stone-500">
              <th className="py-2">Customer</th><th>Bookings</th><th>Total spent</th><th>Last booked</th>
            </tr>
          </thead>
          <tbody>
            {topCustomers.map((row) => (
              <tr key={row.name} className="border-b border-stone-100 text-stone-700">
                <td className="py-2">{row.name}</td><td>{row.bookings}</td><td>{row.spent}</td><td>{row.last}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </ChartCard>
    </div>
  );
}
