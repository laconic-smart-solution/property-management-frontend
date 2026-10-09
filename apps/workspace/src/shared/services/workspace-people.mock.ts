import type { WorkspaceDateRange } from "@workspace/shared/lib/workspace-date-range";
import {
  scaleCount,
  scaleFactorForRange,
  seriesForRange,
} from "@workspace/shared/lib/workspace-mock-scale";
import type {
  WorkspaceCard,
  WorkspaceChart,
  WorkspaceChartPoint,
} from "@workspace/shared/types/workspace-api.types";

/**
 * Stand-in for a future `GET /api/v1/dashboard/people/{cards,charts}`.
 * Identity only — counts of who is in the directory, not what they paid.
 * Baseline is a "Monthly" window; cards and charts honor from/to like Inventory.
 */
const BASE_PEOPLE_CARDS: WorkspaceCard[] = [
  { permission: { code: "dashboard.customer_total", name: "Total customers" }, count: 240 },
  { permission: { code: "dashboard.customer_active", name: "Active" }, count: 210 },
  { permission: { code: "dashboard.customer_inactive", name: "Inactive" }, count: 30 },

  { permission: { code: "dashboard.tenant_total", name: "Total tenants" }, count: 210 },
  { permission: { code: "dashboard.tenant_occupying", name: "Occupying" }, count: 186 },
  { permission: { code: "dashboard.tenant_pending_move_in", name: "Pending move-in" }, count: 16 },
  { permission: { code: "dashboard.tenant_moved_out", name: "Moved out" }, count: 8 },

  { permission: { code: "dashboard.staff_total", name: "Total staff" }, count: 42 },
  { permission: { code: "dashboard.staff_active", name: "Active" }, count: 36 },
  { permission: { code: "dashboard.staff_invited", name: "Invited" }, count: 4 },
  { permission: { code: "dashboard.staff_disabled", name: "Disabled" }, count: 2 },

  { permission: { code: "dashboard.role_total", name: "Total roles" }, count: 12 },
  { permission: { code: "dashboard.role_system", name: "System" }, count: 5 },
  { permission: { code: "dashboard.role_custom", name: "Custom" }, count: 7 },
];

const BASE_PEOPLE_CHARTS: {
  permission: WorkspaceChart["permission"];
  kind: "time-series" | "category-series" | "breakdown";
  monthlyTotal?: number;
  pattern?: number[];
  series?: WorkspaceChartPoint[];
  breakdown?: WorkspaceChartPoint[];
}[] = [
  {
    permission: { code: "dashboard.customer_added_trend", name: "New customers" },
    kind: "time-series",
    monthlyTotal: 18,
    pattern: [2, 4, 1, 5, 3, 3],
  },
  {
    permission: { code: "dashboard.role_assignment_coverage", name: "Staff with a role" },
    kind: "breakdown",
    breakdown: [
      { label: "Assigned", value: 38 },
      { label: "Unassigned", value: 4 },
    ],
  },
  {
    permission: { code: "dashboard.tenant_by_project", name: "Tenants by project" },
    kind: "category-series",
    series: [
      { label: "Riverside", value: 42 },
      { label: "Lotus Tower", value: 28 },
      { label: "Marina Bay", value: 55 },
      { label: "Sky Garden", value: 22 },
      { label: "Coastal Point", value: 39 },
    ],
  },
  {
    permission: { code: "dashboard.staff_by_role", name: "Staff by role" },
    kind: "breakdown",
    breakdown: [
      { label: "Admin", value: 3 },
      { label: "Property manager", value: 8 },
      { label: "Front desk", value: 12 },
      { label: "Accountant", value: 5 },
      { label: "Maintenance", value: 8 },
      { label: "Viewer", value: 6 },
    ],
  },
];

export function getMockPeopleCards(range: WorkspaceDateRange): WorkspaceCard[] {
  const factor = scaleFactorForRange(range);
  return BASE_PEOPLE_CARDS.map((card) => ({
    ...card,
    count: scaleCount(card.count, factor),
  }));
}

export function getMockPeopleCharts(range: WorkspaceDateRange): WorkspaceChart[] {
  const factor = scaleFactorForRange(range);
  return BASE_PEOPLE_CHARTS.map((chart) => {
    if (chart.kind === "time-series") {
      return {
        permission: chart.permission,
        series: seriesForRange(range, chart.pattern ?? [], chart.monthlyTotal ?? 0),
      };
    }
    if (chart.kind === "category-series") {
      return {
        permission: chart.permission,
        series: (chart.series ?? []).map((point) => ({
          ...point,
          value: scaleCount(point.value, factor),
        })),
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
