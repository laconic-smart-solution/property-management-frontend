import { useQuery } from "@tanstack/react-query";
import type { WorkspaceDateRange } from "@workspace/shared/lib/workspace-date-range";
import {
  getInventoryCards,
  getInventoryCharts,
} from "@workspace/shared/services/workspace-inventory.service";

export function useInventoryCards(range: WorkspaceDateRange) {
  return useQuery({
    queryKey: ["workspace", "inventory", "cards", range.preset, range.from, range.to],
    queryFn: () => getInventoryCards(range),
  });
}

export function useInventoryCharts(range: WorkspaceDateRange) {
  return useQuery({
    queryKey: ["workspace", "inventory", "charts", range.preset, range.from, range.to],
    queryFn: () => getInventoryCharts(range),
  });
}
