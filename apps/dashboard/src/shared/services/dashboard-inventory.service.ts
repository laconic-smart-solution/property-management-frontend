import {
  getMockInventoryCards,
  getMockInventoryCharts,
} from "@dashboard/shared/services/dashboard-inventory.mock";
import type { DashboardDateRange } from "@dashboard/shared/lib/dashboard-date-range";
import type {
  DashboardCard,
  DashboardChart,
} from "@dashboard/shared/types/dashboard-api.types";

// NOTE: backend hasn't built the inventory dashboard endpoints yet, so these
// serve mock data. Cards and charts both honor `from`/`to`. Once the endpoints
// exist, swap each body below for a real client call.

export async function getInventoryCards(range: DashboardDateRange): Promise<DashboardCard[]> {
  // const res = await dashboardClient.get<DashboardApiResponse<DashboardCard[]>>("/inventory/cards", {
  //   params: { from: range.from, to: range.to },
  // });
  return getMockInventoryCards(range);
}

export async function getInventoryCharts(range: DashboardDateRange): Promise<DashboardChart[]> {
  // const res = await dashboardClient.get<DashboardApiResponse<DashboardChart[]>>("/inventory/charts", {
  //   params: { from: range.from, to: range.to },
  // });
  return getMockInventoryCharts(range);
}
