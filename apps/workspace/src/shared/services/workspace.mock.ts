import type { WorkspaceDateRange } from "@workspace/shared/lib/workspace-date-range";
import { ALL_CUSTOMERS_VALUE, WORKSPACE_CUSTOMERS_MOCK } from "@workspace/shared/lib/workspace-customers.mock";
import {
  scaleCount,
  scaleFactorForRange,
  seriesForRange,
} from "@workspace/shared/lib/workspace-mock-scale";
import type {
  WorkspaceCard,
  WorkspaceChart,
} from "@workspace/shared/types/workspace-api.types";

/**
 * Stand-in for the not-yet-built `GET /api/v1/dashboard/cards` and
 * `GET /api/v1/dashboard/charts` endpoints. Shaped exactly like the agreed
 * response contract so swapping to the real calls in `dashboard.service.ts`
 * is a one-line change once the backend ships them. These baseline numbers
 * represent a "Monthly" window. Period cards scale with from/to + customer;
 * live cards scale with customer only. Charts still scale/bucket to the
 * selected range and customer so both filters visibly do something before
 * real backend filtering exists.
 */

const CUSTOMER_SHARE = [0.38, 0.27, 0.22, 0.13];

function scaleFactorForCustomer(customerId: string): number {
  if (customerId === ALL_CUSTOMERS_VALUE) return 1;
  const index = WORKSPACE_CUSTOMERS_MOCK.findIndex((customer) => customer.id === customerId);
  return CUSTOMER_SHARE[index] ?? 0.2;
}

const BASE_WORKSPACE_CARDS: WorkspaceCard[] = [
  // Period — scaled by date range + customer
  {
    permission: { code: "dashboard.booking_new_in_period", name: "Bookings" },
    count: 4,
    scope: "period",
  },
  {
    permission: { code: "dashboard.contract_signed_in_period", name: "Contracts" },
    count: 1,
    scope: "period",
  },
  {
    permission: { code: "dashboard.invoice_issued_in_period", name: "Invoices" },
    count: 2,
    scope: "period",
  },
  {
    permission: { code: "dashboard.invoice_collected_in_period", name: "Revenue" },
    count: 18600,
    format: "currency",
    scope: "period",
  },

  // Live — customer only; date range does not apply
  {
    permission: { code: "dashboard.booking_in_house_now", name: "In-house now" },
    count: 6,
    scope: "live",
  },
  {
    permission: { code: "dashboard.contract_expiring_soon", name: "Contracts expiring soon" },
    count: 2,
    scope: "live",
  },
  {
    permission: { code: "dashboard.invoice_overdue", name: "Overdue invoices" },
    count: 3,
    scope: "live",
  },
  {
    permission: { code: "dashboard.invoice_outstanding", name: "Outstanding" },
    count: 4200,
    format: "currency",
    scope: "live",
  },
];

/** Shape + monthly totals. Series axes are built from the selected range. */
const BASE_WORKSPACE_CHARTS: {
  permission: WorkspaceChart["permission"];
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

export function getMockWorkspaceCards(
  range: WorkspaceDateRange,
  customerId: string = ALL_CUSTOMERS_VALUE,
): WorkspaceCard[] {
  const customerFactor = scaleFactorForCustomer(customerId);
  const periodFactor = scaleFactorForRange(range) * customerFactor;
  return BASE_WORKSPACE_CARDS.map((card) => ({
    ...card,
    count: scaleCount(card.count, card.scope === "live" ? customerFactor : periodFactor),
  }));
}

export function getMockWorkspaceCharts(
  range: WorkspaceDateRange,
  customerId: string = ALL_CUSTOMERS_VALUE,
): WorkspaceChart[] {
  const customerFactor = scaleFactorForCustomer(customerId);
  const factor = scaleFactorForRange(range) * customerFactor;
  return BASE_WORKSPACE_CHARTS.map((chart) => {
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
