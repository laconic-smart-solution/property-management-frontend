import type { DashboardDateRange } from "@dashboard/shared/lib/dashboard-date-range";
import { ALL_CUSTOMERS_VALUE, DASHBOARD_CUSTOMERS_MOCK } from "@dashboard/shared/lib/dashboard-customers.mock";
import {
  scaleCount,
  scaleFactorForRange,
  seriesForRange,
} from "@dashboard/shared/lib/dashboard-mock-scale";
import type {
  DashboardCard,
  DashboardChart,
} from "@dashboard/shared/types/dashboard-api.types";

/**
 * Stand-in for the not-yet-built `GET /api/v1/dashboard/cards` and
 * `GET /api/v1/dashboard/charts` endpoints. Shaped exactly like the agreed
 * response contract so swapping to the real calls in `dashboard.service.ts`
 * is a one-line change once the backend ships them. These baseline numbers
 * represent a "Monthly" window — cards and charts both scale/bucket to the
 * selected from/to range and customer so both filters visibly do something
 * before real backend filtering exists.
 */

const CUSTOMER_SHARE = [0.38, 0.27, 0.22, 0.13];

function scaleFactorForCustomer(customerId: string): number {
  if (customerId === ALL_CUSTOMERS_VALUE) return 1;
  const index = DASHBOARD_CUSTOMERS_MOCK.findIndex((customer) => customer.id === customerId);
  return CUSTOMER_SHARE[index] ?? 0.2;
}

const BASE_DASHBOARD_CARDS: DashboardCard[] = [
  // Booking
  { permission: { code: "dashboard.booking_total", name: "Total bookings" }, count: 128 },
  { permission: { code: "dashboard.booking_pending_approval", name: "Pending approval" }, count: 9 },
  { permission: { code: "dashboard.booking_confirmed", name: "Confirmed" }, count: 104 },
  { permission: { code: "dashboard.booking_cancelled", name: "Cancelled / rejected" }, count: 15 },

  // Rental
  { permission: { code: "dashboard.rental_total", name: "Total rental contracts" }, count: 64 },
  { permission: { code: "dashboard.rental_active", name: "Active" }, count: 51 },
  { permission: { code: "dashboard.rental_expiring_soon", name: "Expiring soon" }, count: 6 },

  // Contract
  { permission: { code: "dashboard.contract_total", name: "Total contracts" }, count: 42 },
  { permission: { code: "dashboard.contract_active", name: "Active" }, count: 35 },
  { permission: { code: "dashboard.contract_expiring_soon", name: "Expiring soon" }, count: 4 },

  // Service (service-offer catalog)
  { permission: { code: "dashboard.service_total", name: "Total service offers" }, count: 23 },
  { permission: { code: "dashboard.service_active", name: "Active offers" }, count: 19 },
  { permission: { code: "dashboard.service_inactive", name: "Inactive offers" }, count: 4 },

  // Invoice
  { permission: { code: "dashboard.invoice_total", name: "Total invoices" }, count: 210 },
  { permission: { code: "dashboard.invoice_due_soon", name: "Due soon" }, count: 12 },
  { permission: { code: "dashboard.invoice_overdue", name: "Overdue" }, count: 7 },
  { permission: { code: "dashboard.invoice_paid", name: "Paid" }, count: 178 },
];

/** Shape + monthly totals. Series axes are built from the selected range. */
const BASE_DASHBOARD_CHARTS: {
  permission: DashboardChart["permission"];
  kind: "series" | "breakdown";
  monthlyTotal: number;
  pattern: number[];
  breakdown?: { label: string; value: number }[];
}[] = [
  {
    permission: { code: "dashboard.booking_volume_trend", name: "Booking volume" },
    kind: "series",
    monthlyTotal: 128,
    pattern: [14, 18, 11, 22, 27, 19, 17],
  },
  {
    permission: { code: "dashboard.booking_status_breakdown", name: "Bookings by status" },
    kind: "breakdown",
    monthlyTotal: 128,
    pattern: [],
    breakdown: [
      { label: "Confirmed", value: 104 },
      { label: "Pending approval", value: 9 },
      { label: "Cancelled / rejected", value: 15 },
    ],
  },
  {
    permission: { code: "dashboard.rental_expiring_by_month", name: "Rental contracts expiring" },
    kind: "series",
    monthlyTotal: 6,
    pattern: [2, 4, 1, 6, 3, 5],
  },
  {
    permission: { code: "dashboard.contract_expiring_by_month", name: "Contracts expiring" },
    kind: "series",
    monthlyTotal: 4,
    pattern: [1, 2, 0, 3, 1, 4],
  },
  {
    permission: { code: "dashboard.rental_status_breakdown", name: "Rental contracts by status" },
    kind: "breakdown",
    monthlyTotal: 64,
    pattern: [],
    breakdown: [
      { label: "Active", value: 51 },
      { label: "Inactive", value: 13 },
    ],
  },
  {
    permission: { code: "dashboard.invoice_revenue_trend", name: "Invoice revenue" },
    kind: "series",
    monthlyTotal: 498700,
    pattern: [412000, 438500, 401200, 465800, 512300, 498700],
  },
  {
    permission: { code: "dashboard.invoice_status_breakdown", name: "Invoices by status" },
    kind: "breakdown",
    monthlyTotal: 210,
    pattern: [],
    breakdown: [
      { label: "Paid", value: 178 },
      { label: "Due soon", value: 12 },
      { label: "Overdue", value: 7 },
      { label: "Pending", value: 13 },
    ],
  },
];

export function getMockDashboardCards(
  range: DashboardDateRange,
  customerId: string = ALL_CUSTOMERS_VALUE,
): DashboardCard[] {
  const factor = scaleFactorForRange(range) * scaleFactorForCustomer(customerId);
  return BASE_DASHBOARD_CARDS.map((card) => ({
    ...card,
    count: scaleCount(card.count, factor),
  }));
}

export function getMockDashboardCharts(
  range: DashboardDateRange,
  customerId: string = ALL_CUSTOMERS_VALUE,
): DashboardChart[] {
  const customerFactor = scaleFactorForCustomer(customerId);
  const factor = scaleFactorForRange(range) * customerFactor;
  return BASE_DASHBOARD_CHARTS.map((chart) => {
    if (chart.kind === "series") {
      return {
        permission: chart.permission,
        series: seriesForRange(range, chart.pattern, chart.monthlyTotal * customerFactor),
      };
    }
    return {
      permission: chart.permission,
      breakdown: (chart.breakdown ?? []).map((point) => ({
        ...point,
        value: scaleCount(point.value, factor),
      })),
    };
  });
}
