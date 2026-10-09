import { ArrowUpRight, type LucideIcon } from "lucide-react";
import { useNavigate } from "react-router-dom";
import type { StatCardData } from "../mock/mockData";

export default function StatCard({
  label,
  data,
  icon: Icon,
  accent = "#78716c",
  route,
}: {
  label: string;
  data: StatCardData;
  icon?: LucideIcon;
  accent?: string;
  /** Real admin-host route to open on "view details" — falls back to a console log when a catalog item has none (e.g. Cross-Module). */
  route?: string;
}) {
  const navigate = useNavigate();
  const toneClass =
    data?.tone === "bad" ? "text-status-critical" : data?.tone === "warn" ? "text-status-warning" : "text-foreground";

  const rawValue = data?.value;
  let displayValue = "0";
  if (rawValue !== undefined && rawValue !== null) {
    if (typeof rawValue === "number") {
      const isCurrency = data?.format === "currency" || label.toLowerCase().includes("revenue") || label.toLowerCase().includes("rent");
      displayValue = isCurrency
        ? new Intl.NumberFormat("th-TH", {
            style: "currency",
            currency: "THB",
            maximumFractionDigits: 2,
          }).format(rawValue)
        : rawValue.toLocaleString();
    } else {
      displayValue = String(rawValue);
    }
  }

  return (
    <div className="flex h-full flex-col justify-between">
      <div className="flex items-start justify-between gap-1.5">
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
        <button
          type="button"
          className="flex size-5 shrink-0 cursor-pointer items-center justify-center rounded-md text-muted-foreground/50 hover:bg-accent hover:text-accent-foreground"
          title="View details"
          aria-label={`View details for ${label}`}
          onClick={(e) => {
            e.stopPropagation();
            if (route) navigate(route);
            else console.log(`View details: ${label}`);
          }}
        >
          <ArrowUpRight className="size-3.5" />
        </button>
      </div>
      <div className={`text-[26px] leading-tight font-bold ${toneClass}`}>{displayValue}</div>
    </div>
  );
}
