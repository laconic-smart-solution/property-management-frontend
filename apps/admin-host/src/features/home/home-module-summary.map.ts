import type { ModuleId } from "@/modules";
import type {
  HomeModuleMetric,
  HomeModuleSummary,
  HomeModuleSummaryPayload,
} from "@/features/home/home-module-summary.types";

export function metricsFromPayload(
  payload: HomeModuleSummaryPayload,
): HomeModuleMetric[] {
  switch (payload.kind) {
    case "analytics-overview": {
      const { kpis, todayOps } = payload.data;
      return [
        {
          key: "totalRevenue",
          label: "Revenue",
          value: kpis.totalRevenue.value,
          format: "currency",
        },
        {
          key: "totalBookings",
          label: "Bookings",
          value: kpis.totalBookings.value,
          format: "number",
        },
        {
          key: "openTickets",
          label: "Open tickets",
          value: todayOps.openTickets,
          format: "number",
        },
      ];
    }
    case "occupancy-live": {
      const { portfolio } = payload.data;
      return [
        {
          key: "occupancyRatePercent",
          label: "Occupancy",
          value: portfolio.occupancyRatePercent,
          format: "percent",
        },
        {
          key: "occupiedUnits",
          label: "Occupied",
          value: portfolio.occupiedUnits,
          format: "number",
        },
        {
          key: "totalUnits",
          label: "Units",
          value: portfolio.totalUnits,
          format: "number",
        },
      ];
    }
    case "reservation-summary": {
      const d = payload.data;
      return [
        {
          key: "totalBookings",
          label: "Total",
          value: d.totalBookings,
          format: "number",
        },
        {
          key: "pending",
          label: "Pending",
          value: d.pending,
          format: "number",
        },
        {
          key: "revenue",
          label: "Revenue",
          value: d.revenue,
          format: "currency",
        },
      ];
    }
    case "tax-invoice-summary": {
      const d = payload.data;
      return [
        {
          key: "totalInvoices",
          label: "Invoices",
          value: d.totalInvoices,
          format: "number",
        },
        {
          key: "overdue",
          label: "Overdue",
          value: d.overdue,
          format: "number",
        },
        {
          key: "revenue",
          label: "Revenue",
          value: d.revenue,
          format: "currency",
        },
      ];
    }
    case "maintenance-ticket-summary": {
      const d = payload.data;
      return [
        {
          key: "total",
          label: "Total",
          value: d.total,
          format: "number",
        },
        {
          key: "pending",
          label: "Pending",
          value: d.pending,
          format: "number",
        },
        {
          key: "inProgress",
          label: "In progress",
          value: d.inProgress,
          format: "number",
        },
      ];
    }
    case "pageable-total": {
      const d = payload.data;
      const metrics: HomeModuleMetric[] = [
        {
          key: "totalElements",
          label: "Total",
          value: d.totalElements,
          format: "number",
        },
      ];
      if (d.buckets) {
        for (const [key, value] of Object.entries(d.buckets).slice(0, 2)) {
          metrics.push({
            key,
            label: key
              .replace(/([A-Z])/g, " $1")
              .replace(/^./, (c) => c.toUpperCase()),
            value,
            format: "number",
          });
        }
      }
      return metrics;
    }
  }
}

export function buildHomeModuleSummary(
  moduleId: ModuleId,
  payload: HomeModuleSummaryPayload,
): HomeModuleSummary {
  return {
    moduleId,
    payload,
    metrics: metricsFromPayload(payload),
  };
}

export function formatHomeMetricValue(metric: HomeModuleMetric): string {
  const { value, format } = metric;
  if (typeof value === "string") return value;

  switch (format) {
    case "currency":
      return formatCompactThb(value);
    case "percent":
      return `${value.toFixed(value % 1 === 0 ? 0 : 1)}%`;
    case "number":
    default:
      return new Intl.NumberFormat(undefined).format(value);
  }
}

/** Compact THB for home cards: `THB 850`, `THB 53.5k`, `THB 5.3M`. */
export function formatCompactThb(value: number): string {
  if (!Number.isFinite(value)) return "THB 0";
  const sign = value < 0 ? "-" : "";
  const abs = Math.abs(value);

  const trim = (n: number): string => {
    const fixed = n.toFixed(1);
    return fixed.endsWith(".0") ? fixed.slice(0, -2) : fixed;
  };

  if (abs < 1_000) {
    return `${sign}THB ${new Intl.NumberFormat(undefined, {
      maximumFractionDigits: 0,
    }).format(abs)}`;
  }
  if (abs < 1_000_000) {
    return `${sign}THB ${trim(abs / 1_000)}k`;
  }
  return `${sign}THB ${trim(abs / 1_000_000)}M`;
}

export function toFiniteNumber(value: unknown, fallback = 0): number {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}
