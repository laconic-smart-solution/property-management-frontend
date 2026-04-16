import { Bar, Doughnut } from "react-chartjs-2";
import "../lib/chartjs";
import { ChartCard } from "../components/ChartCard";
import { KpiCard } from "../components/KpiCard";
import { CHART_COLORS } from "../shared/lib/analytics.constants";
import {
  bookingSourceData,
  bookingVolumeData,
  topCustomers,
} from "../shared/mock/analytics.mock";

export function BookingAnalyticsPage() {
  return (
    <div className="space-y-4 pb-8">
      <div>
        <h2 className="text-xl font-semibold text-stone-900">Bookings</h2>
        <p className="mt-0.5 text-sm text-stone-500">Patterns in how customers book</p>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard label="Total bookings" value={342} change={18.1} />
        <KpiCard label="Avg duration" value={3.2} unit="days" change={1.4} />
        <KpiCard label="Cancellation rate" value={8} unit="%" change={-1.1} />
        <KpiCard label="Repeat rate" value={64} unit="%" change={4.7} />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <ChartCard title="Booking volume" subtitle="Daily booking counts">
          <div className="h-[260px]">
            <Bar
              data={{
                labels: bookingVolumeData.map((item) => item.label),
                datasets: [
                  {
                    label: "Bookings",
                    data: bookingVolumeData.map((item) => item.value),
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
                labels: bookingSourceData.map((entry) => entry.source),
                datasets: [
                  {
                    data: bookingSourceData.map((entry) => entry.value),
                    backgroundColor: bookingSourceData.map(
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
