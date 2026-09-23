import {
  getMockWorkspaceCards,
  getMockWorkspaceCharts,
} from "@workspace/shared/services/workspace.mock";
import type { WorkspaceFilters } from "@workspace/shared/lib/workspace-filters";
import type {
  WorkspaceCard,
  WorkspaceChart,
} from "@workspace/shared/types/workspace-api.types";

// NOTE: backend hasn't built `GET /api/v1/dashboard/cards` / `/charts` yet, so
// these serve mock data for now (see dashboard.mock.ts). Cards and charts both
// honor `from`/`to` and `customerId`; `workspace-client.ts` already has the authenticated
// axios instance ready — once the endpoints exist, swap each body below for
// the commented-out call and delete the mock import.

export async function getWorkspaceCards(
  filters: WorkspaceFilters,
): Promise<WorkspaceCard[]> {
  // const res = await workspaceClient.get<WorkspaceApiResponse<WorkspaceCard[]>>("/cards", {
  //   params: { from: filters.range.from, to: filters.range.to, customerId: filters.customerId },
  // });
  // const payload = res.data;
  // if (!payload.success || !payload.data) {
  //   throw new Error(payload.message || "Failed to load dashboard cards");
  // }
  // return payload.data;
  return getMockWorkspaceCards(filters.range, filters.customerId);
}

export async function getWorkspaceCharts(
  filters: WorkspaceFilters,
): Promise<WorkspaceChart[]> {
  // const res = await workspaceClient.get<WorkspaceApiResponse<WorkspaceChart[]>>("/charts", {
  //   params: { from: filters.range.from, to: filters.range.to, customerId: filters.customerId },
  // });
  // const payload = res.data;
  // if (!payload.success || !payload.data) {
  //   throw new Error(payload.message || "Failed to load dashboard charts");
  // }
  // return payload.data;
  return getMockWorkspaceCharts(filters.range, filters.customerId);
}
