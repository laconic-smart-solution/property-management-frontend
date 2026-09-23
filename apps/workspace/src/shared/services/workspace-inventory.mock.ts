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
 * Stand-in for a future `GET /api/v1/dashboard/inventory/{cards,charts}`.
 * Baseline numbers represent a "Monthly" window — cards, time-series charts,
 * and breakdowns all honor the selected from/to range until the backend
 * filters for real.
 */
const BASE_INVENTORY_CARDS: WorkspaceCard[] = [
  { permission: { code: "dashboard.project_total", name: "Total projects" }, count: 12 },
  { permission: { code: "dashboard.project_active", name: "Active" }, count: 9 },
  { permission: { code: "dashboard.project_under_construction", name: "Under construction" }, count: 3 },

  { permission: { code: "dashboard.building_total", name: "Total buildings" }, count: 34 },
  { permission: { code: "dashboard.building_floors_mapped", name: "Floors mapped" }, count: 30 },
  { permission: { code: "dashboard.building_missing_floors", name: "Missing floor data" }, count: 4 },

  { permission: { code: "dashboard.unit_total", name: "Total units" }, count: 420 },
  { permission: { code: "dashboard.unit_occupied", name: "Occupied" }, count: 350 },
  { permission: { code: "dashboard.unit_vacant", name: "Vacant" }, count: 55 },
  { permission: { code: "dashboard.unit_under_maintenance", name: "Under maintenance" }, count: 15 },

  { permission: { code: "dashboard.facility_total", name: "Total facilities" }, count: 58 },
  { permission: { code: "dashboard.facility_active", name: "Active" }, count: 52 },
  { permission: { code: "dashboard.facility_inactive", name: "Inactive" }, count: 6 },
];

const BASE_INVENTORY_CHARTS: {
  permission: WorkspaceChart["permission"];
  kind: "time-series" | "category-series" | "breakdown";
  monthlyTotal?: number;
  pattern?: number[];
  series?: WorkspaceChartPoint[];
  breakdown?: WorkspaceChartPoint[];
}[] = [
  {
    permission: { code: "dashboard.unit_vacant_by_project", name: "Vacant units by project" },
    kind: "category-series",
    series: [
      { label: "Riverside", value: 12 },
      { label: "Lotus Tower", value: 8 },
      { label: "Marina Bay", value: 15 },
      { label: "Sky Garden", value: 6 },
      { label: "Coastal Point", value: 14 },
    ],
  },
  {
    permission: { code: "dashboard.unit_added_trend", name: "New units added" },
    kind: "time-series",
    monthlyTotal: 56,
    pattern: [8, 12, 5, 15, 10, 6],
  },
  {
    permission: { code: "dashboard.building_count_by_project", name: "Buildings per project" },
    kind: "category-series",
    series: [
      { label: "Riverside", value: 4 },
      { label: "Lotus Tower", value: 3 },
      { label: "Marina Bay", value: 6 },
      { label: "Sky Garden", value: 2 },
      { label: "Coastal Point", value: 5 },
    ],
  },
  {
    permission: { code: "dashboard.building_hierarchy_health", name: "Hierarchy data gaps" },
    kind: "breakdown",
    breakdown: [
      { label: "Buildings missing floor data", value: 4 },
      { label: "Floors missing unit data", value: 6 },
      { label: "Units missing facility links", value: 40 },
      { label: "Projects missing buildings", value: 1 },
    ],
  },
];

export function getMockInventoryCards(range: WorkspaceDateRange): WorkspaceCard[] {
  const factor = scaleFactorForRange(range);
  return BASE_INVENTORY_CARDS.map((card) => ({
    ...card,
    count: scaleCount(card.count, factor),
  }));
}

export function getMockInventoryCharts(range: WorkspaceDateRange): WorkspaceChart[] {
  const factor = scaleFactorForRange(range);
  return BASE_INVENTORY_CHARTS.map((chart) => {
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
