import {
  getMockDashboardCards,
  getMockDashboardCharts,
} from "@dashboard/shared/services/dashboard.mock";
import type { DashboardFilters } from "@dashboard/shared/lib/dashboard-filters";
import type {
  DashboardCard,
  DashboardChart,
} from "@dashboard/shared/types/dashboard-api.types";

// NOTE: backend hasn't built `GET /api/v1/dashboard/cards` / `/charts` yet, so
// these serve mock data for now (see dashboard.mock.ts). Cards and charts both
// honor `from`/`to`; `customerId` is threaded through the query layer/UI but
// the mock ignores it. `dashboard-client.ts` already has the authenticated
// axios instance ready — once the endpoints exist, swap each body below for
// the commented-out call and delete the mock import.

export async function getDashboardCards(
  filters: DashboardFilters,
): Promise<DashboardCard[]> {
  // const res = await dashboardClient.get<DashboardApiResponse<DashboardCard[]>>("/cards", {
  //   params: { from: filters.range.from, to: filters.range.to, customerId: filters.customerId },
  // });
  // const payload = res.data;
  // if (!payload.success || !payload.data) {
  //   throw new Error(payload.message || "Failed to load dashboard cards");
  // }
  // return payload.data;
  return getMockDashboardCards(filters.range);
}

export async function getDashboardCharts(
  filters: DashboardFilters,
): Promise<DashboardChart[]> {
  // const res = await dashboardClient.get<DashboardApiResponse<DashboardChart[]>>("/charts", {
  //   params: { from: filters.range.from, to: filters.range.to, customerId: filters.customerId },
  // });
  // const payload = res.data;
  // if (!payload.success || !payload.data) {
  //   throw new Error(payload.message || "Failed to load dashboard charts");
  // }
  // return payload.data;
  return getMockDashboardCharts(filters.range);
}
