import {
  getMockPeopleCards,
  getMockPeopleCharts,
} from "@workspace/shared/services/workspace-people.mock";
import type { WorkspaceDateRange } from "@workspace/shared/lib/workspace-date-range";
import type {
  WorkspaceCard,
  WorkspaceChart,
} from "@workspace/shared/types/workspace-api.types";

// NOTE: backend hasn't built the people dashboard endpoints yet, so these
// serve mock data. Cards and charts both honor `from`/`to`.

export async function getPeopleCards(range: WorkspaceDateRange): Promise<WorkspaceCard[]> {
  // const res = await workspaceClient.get<WorkspaceApiResponse<WorkspaceCard[]>>("/people/cards", {
  //   params: { from: range.from, to: range.to },
  // });
  return getMockPeopleCards(range);
}

export async function getPeopleCharts(range: WorkspaceDateRange): Promise<WorkspaceChart[]> {
  // const res = await workspaceClient.get<WorkspaceApiResponse<WorkspaceChart[]>>("/people/charts", {
  //   params: { from: range.from, to: range.to },
  // });
  return getMockPeopleCharts(range);
}
