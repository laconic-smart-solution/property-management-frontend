import type { RankedItem } from "../mock/mockData";
import { WidgetLabel } from "./WidgetLabel";

export default function RankedBarList({ label, data }: { label: string; data: RankedItem[] }) {
  const rows = Array.isArray(data) ? data : [];
  const max = Math.max(1, ...rows.map((r) => r.pct));

  return (
    <div className="flex h-full flex-col">
      <WidgetLabel>{label}</WidgetLabel>
      <div className="flex flex-col gap-2">
        {rows.map((row) => (
          <div key={row.label}>
            <div className="mb-0.5 flex justify-between text-[11px]">
              <span>{row.label}</span>
              <span>{row.pct}%</span>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-muted">
              <div className="h-full rounded-full bg-primary" style={{ width: `${(row.pct / max) * 100}%` }} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
