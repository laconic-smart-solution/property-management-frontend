import type { LucideIcon } from "lucide-react";
import type { GaugeData } from "../mock/mockData";

export default function Gauge({
  label,
  data,
  icon: Icon,
  accent = "#78716c",
}: {
  label: string;
  data: GaugeData;
  icon?: LucideIcon;
  accent?: string;
}) {
  const value = Math.max(0, Math.min(100, Number(data.value) || 0));
  const gradient = `conic-gradient(#e7ae59 ${value}%, #e7e5e4 ${value}% 100%)`;

  return (
    <div className="flex h-full flex-col justify-between">
      <div className="flex min-w-0 items-center gap-2">
        {Icon ? (
          <span
            className="flex size-6 shrink-0 items-center justify-center rounded-md"
            style={{ backgroundColor: `${accent}29`, color: accent }}
            aria-hidden
          >
            <Icon className="size-3.5" />
          </span>
        ) : null}
        <p className="truncate text-[11px] font-medium text-muted-foreground">{label}</p>
      </div>
      <div className="mx-auto flex size-18 items-center justify-center rounded-full" style={{ background: gradient }}>
        <div className="flex size-13 items-center justify-center rounded-full bg-card">
          <span className="text-[13px] font-bold">{value}%</span>
        </div>
      </div>
    </div>
  );
}
