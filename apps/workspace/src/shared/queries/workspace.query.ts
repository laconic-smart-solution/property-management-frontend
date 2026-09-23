import { useQuery } from "@tanstack/react-query";
import type { WorkspaceFilters } from "@workspace/shared/lib/workspace-filters";
import {
  getWorkspaceCards,
  getWorkspaceCharts,
} from "@workspace/shared/services/workspace.service";

export function useWorkspaceCards(filters: WorkspaceFilters) {
  return useQuery({
    queryKey: [
      "workspace",
      "cards",
      filters.range.preset,
      filters.range.from,
      filters.range.to,
      filters.customerId,
    ],
    queryFn: () => getWorkspaceCards(filters),
  });
}

export function useWorkspaceCharts(filters: WorkspaceFilters) {
  return useQuery({
    queryKey: [
      "workspace",
      "charts",
      filters.range.preset,
      filters.range.from,
      filters.range.to,
      filters.customerId,
    ],
    queryFn: () => getWorkspaceCharts(filters),
  });
}
