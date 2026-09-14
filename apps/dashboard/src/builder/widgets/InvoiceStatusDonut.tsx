import "../lib/chartjs-setup";
import { Doughnut } from "react-chartjs-2";
import type { InvoiceStatusData } from "../mock/mockData";
import { WidgetLabel } from "./WidgetLabel";

const compactTHB = new Intl.NumberFormat(undefined, { notation: "compact", maximumFractionDigits: 2 });

function formatTHB(value: number): string {
  return `฿${compactTHB.format(value)}`;
}

export default function InvoiceStatusDonut({ label, data }: { label: string; data: InvoiceStatusData }) {
  const slices = data.slices ?? [];
  const totalCount = slices.reduce((sum, s) => sum + s.count, 0);
  const totalAmount = slices.reduce((sum, s) => sum + s.amount, 0);

  return (
    <div className="flex h-full flex-col">
      <div className="mb-1 flex items-start justify-between gap-2">
        <WidgetLabel>{label}</WidgetLabel>
        <span className="shrink-0 text-[11px] font-medium text-muted-foreground">{totalCount} invoices</span>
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
                        return slice ? `${slice.status}: ${slice.count} · ${formatTHB(slice.amount)}` : "";
                      },
                    },
                  },
                },
              }}
            />
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-[12px] leading-tight font-bold text-foreground">{formatTHB(totalAmount)}</span>
              <span className="text-[8px] text-muted-foreground">total</span>
            </div>
          </div>
          <div className="flex min-w-0 flex-1 flex-col gap-1 text-[11px]">
            {slices.map((slice) => (
              <div key={slice.status} className="flex items-center gap-1.5">
                <span className="size-2 shrink-0 rounded-xs" style={{ background: slice.color }} />
                <span className="min-w-0 flex-1 truncate text-foreground">{slice.status}</span>
                <span className="shrink-0 text-muted-foreground">{slice.count}</span>
                <span className="w-14 shrink-0 text-right font-semibold text-foreground">{formatTHB(slice.amount)}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
