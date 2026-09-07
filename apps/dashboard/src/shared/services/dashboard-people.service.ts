import {
  getMockPeopleCards,
  getMockPeopleCharts,
} from "@dashboard/shared/services/dashboard-people.mock";
import type { DashboardDateRange } from "@dashboard/shared/lib/dashboard-date-range";
import type {
  DashboardCard,
  DashboardChart,
} from "@dashboard/shared/types/dashboard-api.types";

// NOTE: backend hasn't built the people dashboard endpoints yet, so these
// serve mock data. Cards and charts both honor `from`/`to`.

export async function getPeopleCards(range: DashboardDateRange): Promise<DashboardCard[]> {
  // const res = await dashboardClient.get<DashboardApiResponse<DashboardCard[]>>("/people/cards", {
  //   params: { from: range.from, to: range.to },
  // });
  return getMockPeopleCards(range);
}

export async function getPeopleCharts(range: DashboardDateRange): Promise<DashboardChart[]> {
  // const res = await dashboardClient.get<DashboardApiResponse<DashboardChart[]>>("/people/charts", {
  //   params: { from: range.from, to: range.to },
  // });
  return getMockPeopleCharts(range);
}
