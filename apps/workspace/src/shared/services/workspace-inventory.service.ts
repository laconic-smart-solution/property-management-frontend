import {
  getMockInventoryCards,
  getMockInventoryCharts,
} from "@workspace/shared/services/workspace-inventory.mock";
import type { WorkspaceDateRange } from "@workspace/shared/lib/workspace-date-range";
import type {
  WorkspaceCard,
  WorkspaceChart,
} from "@workspace/shared/types/workspace-api.types";

// NOTE: backend hasn't built the inventory dashboard endpoints yet, so these
// serve mock data. Cards and charts both honor `from`/`to`. Once the endpoints
// exist, swap each body below for a real client call.

export async function getInventoryCards(range: WorkspaceDateRange): Promise<WorkspaceCard[]> {
  // const res = await workspaceClient.get<WorkspaceApiResponse<WorkspaceCard[]>>("/inventory/cards", {
  //   params: { from: range.from, to: range.to },
  // });
  return getMockInventoryCards(range);
}

export async function getInventoryCharts(range: WorkspaceDateRange): Promise<WorkspaceChart[]> {
  // const res = await workspaceClient.get<WorkspaceApiResponse<WorkspaceChart[]>>("/inventory/charts", {
  //   params: { from: range.from, to: range.to },
  // });
  return getMockInventoryCharts(range);
}
