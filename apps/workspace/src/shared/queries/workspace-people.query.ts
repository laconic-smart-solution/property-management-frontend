import { useQuery } from "@tanstack/react-query";
import type { WorkspaceDateRange } from "@workspace/shared/lib/workspace-date-range";
import { getPeopleCards, getPeopleCharts } from "@workspace/shared/services/workspace-people.service";

export function usePeopleCards(range: WorkspaceDateRange) {
  return useQuery({
    queryKey: ["workspace", "people", "cards", range.preset, range.from, range.to],
    queryFn: () => getPeopleCards(range),
  });
}

export function usePeopleCharts(range: WorkspaceDateRange) {
  return useQuery({
    queryKey: ["workspace", "people", "charts", range.preset, range.from, range.to],
    queryFn: () => getPeopleCharts(range),
  });
}
