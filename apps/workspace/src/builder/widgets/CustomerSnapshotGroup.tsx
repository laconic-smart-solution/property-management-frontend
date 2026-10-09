import { useState } from "react";
import { CalendarCheck, FileSignature, Receipt, type LucideIcon } from "lucide-react";
import type { CardVariantKey } from "../catalog/card-variants";
import type { CustomerSnapshotData, CustomerSnapshotFormat } from "../mock/mockData";
import StatCard from "./StatCard";
import { WidgetLabel } from "./WidgetLabel";

// Column count grows with the card size instead of the tiles themselves
// growing — a bigger card shows more per row at the same tile size, same
// convention as the real Overview page's snapshot-card grid.
const COLS_BY_VARIANT: Record<CardVariantKey, number> = {
  small: 2,
  medium: 2,
  large: 3,
  full: 4,
  bar: 4, // unreachable for this widget (only large/full are offered) — kept for type completeness
  hero: 4,
  action: 4,
};

// Icon/accent per metric, matching the same domain colors used elsewhere in
// the catalog (booking gold, billing teal, contracts orange) — each tile
// renders as an actual StatCard, not a lookalike, so it's pixel-identical
// to the real snapshot cards this widget is bundling together.
const ICON_BY_KEY: Record<string, LucideIcon> = {
  bookings: CalendarCheck,
  contracts: FileSignature,
  expiringSoon: FileSignature,
  unpaid: Receipt,
  overdue: Receipt,
  revenue: Receipt,
};
const ACCENT_BY_KEY: Record<string, string> = {
  bookings: "#e7ae59",
  contracts: "#f97316",
  expiringSoon: "#f97316",
  unpaid: "#0d9488",
  overdue: "#0d9488",
  revenue: "#0d9488",
};
// Same real admin-host routes as the plain per-domain StatCards (see
// itemCatalog.ts) — each tile here bundles a metric from a different
// module, so the route has to be assigned per metric instead of denormalized
// from one domain.
const ROUTE_BY_KEY: Record<string, string> = {
  bookings: "/bookings",
  contracts: "/contracts",
  expiringSoon: "/contracts",
  unpaid: "/billing",
  overdue: "/billing",
  revenue: "/billing",
};

// Bundles several customer-scoped metrics (bookings, contracts, invoices,
// revenue) behind one embedded customer filter, mirroring how the real
// /dashboard Overview page's WorkspaceCustomerFilter scales its snapshot
// cards — same fake proportional scale (dashboard.mock.ts's CUSTOMER_SHARE),
// just grouped into a single placeable widget instead of several cards
// that each need the filter re-applied.
const ALL_CUSTOMERS_VALUE = "all";
const CUSTOMER_SHARE = [0.38, 0.27, 0.22, 0.13];

function scaleFactorForCustomer(customerId: string, customers: { id: string }[]): number {
  if (customerId === ALL_CUSTOMERS_VALUE) return 1;
  const index = customers.findIndex((c) => c.id === customerId);
  return CUSTOMER_SHARE[index] ?? 0.2;
}

function formatMoneyThb(value: string | number | null | undefined): string {
  if (value == null) return "—";
  const n = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(n)) return String(value);
  return new Intl.NumberFormat("th-TH", {
    style: "currency",
    currency: "THB",
    maximumFractionDigits: 2,
  }).format(n);
}

function formatValue(raw: number, format: CustomerSnapshotFormat | undefined): string {
  if (format === "currency") {
    return formatMoneyThb(raw);
  }
  const rounded = Math.round(raw);
  return rounded.toLocaleString();
}

export default function CustomerSnapshotGroup({
  label,
  data,
  variant = "large",
}: {
  label: string;
  data: CustomerSnapshotData;
  variant?: CardVariantKey;
}) {
  const [customerId, setCustomerId] = useState(ALL_CUSTOMERS_VALUE);
  const customers = data.customers ?? [];
  const items = data.items ?? [];
  const factor = scaleFactorForCustomer(customerId, customers);

  // Rows and columns are both explicit `1fr` tracks — every tile is the
  // exact same width AND height (a real grid, not content-sized rows with
  // leftover gaps), the same convention the outer canvas grid itself uses
  // for its cells.
  const cols = COLS_BY_VARIANT[variant];
  const rows = Math.max(1, Math.ceil(items.length / cols));

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="mb-1.5 flex shrink-0 items-center justify-between gap-2">
        <WidgetLabel>{label}</WidgetLabel>
        <select
          value={customerId}
          onChange={(e) => setCustomerId(e.target.value)}
          className="h-6 shrink-0 cursor-pointer rounded-md border border-border bg-card px-1 text-[10px] text-foreground"
          aria-label="Filter by customer"
        >
          <option value={ALL_CUSTOMERS_VALUE}>All customers</option>
          {customers.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>
      <div
        className="grid min-h-0 flex-1 gap-3"
        style={{
          gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
          gridTemplateRows: `repeat(${rows}, minmax(0, 1fr))`,
        }}
      >
        {items.map((item) => (
          <div key={item.key} className="min-h-0 rounded-xl border border-border bg-card p-4">
            <StatCard
              label={item.label}
              data={{ value: formatValue(item.baseValue * factor, item.format), tone: item.tone }}
              icon={ICON_BY_KEY[item.key]}
              accent={ACCENT_BY_KEY[item.key]}
              route={ROUTE_BY_KEY[item.key]}
            />
          </div>
        ))}
      </div>
    </div>
  );
}
