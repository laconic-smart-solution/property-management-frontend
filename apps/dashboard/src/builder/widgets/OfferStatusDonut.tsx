import "../lib/chartjs-setup";
import { Doughnut } from "react-chartjs-2";
import type { ServiceOfferStatusData } from "../mock/mockData";
import { WidgetLabel } from "./WidgetLabel";

export default function OfferStatusDonut({ label, data }: { label: string; data: ServiceOfferStatusData }) {
  const slices = data.slices ?? [];
  const total = slices.reduce((sum, s) => sum + s.count, 0);

  return (
    <div className="flex h-full flex-col">
      <div className="mb-1 flex items-start justify-between gap-2">
        <WidgetLabel>{label}</WidgetLabel>
        <span className="shrink-0 text-[11px] font-medium text-muted-foreground">{total} offers</span>
      </div>
      <div className="flex min-h-0 flex-1 items-center justify-center">
        <div className="flex w-full max-w-xs items-center gap-3">
          <div className="relative flex size-20 shrink-0 items-center justify-center">
            <Doughnut
              data={{
                labels: slices.map((s) => s.status),
                datasets: [
                  { data: slices.map((s) => s.count), backgroundColor: slices.map((s) => s.color), borderWidth: 0 },
                ],
              }}
              options={{
                responsive: true,
                maintainAspectRatio: false,
                cutout: "68%",
                plugins: {
                  legend: { display: false },
                  tooltip: {
                    enabled: true,
                    callbacks: {
                      label: (item) => {
                        const slice = slices[item.dataIndex];
                        if (!slice) return "";
                        const pct = total > 0 ? Math.round((slice.count / total) * 100) : 0;
                        return `${slice.status}: ${slice.count} (${pct}%)`;
                      },
                    },
                  },
                },
              }}
            />
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-[13px] leading-tight font-bold text-foreground">{total}</span>
              <span className="text-[8px] text-muted-foreground">offers</span>
            </div>
          </div>
          <div className="flex min-w-0 flex-1 flex-col gap-1 text-[11px]">
            {slices.map((slice) => {
              const pct = total > 0 ? Math.round((slice.count / total) * 100) : 0;
              return (
                <div key={slice.status} className="flex items-center gap-1.5">
                  <span className="size-2 shrink-0 rounded-xs" style={{ background: slice.color }} />
                  <span className="min-w-0 flex-1 truncate text-foreground">{slice.status}</span>
                  <span className="shrink-0 text-muted-foreground">{slice.count}</span>
                  <span className="w-9 shrink-0 text-right font-semibold text-foreground">{pct}%</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
