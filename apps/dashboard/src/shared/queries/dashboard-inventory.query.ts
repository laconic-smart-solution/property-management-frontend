import { useQuery } from "@tanstack/react-query";
import type { DashboardDateRange } from "@dashboard/shared/lib/dashboard-date-range";
import {
  getInventoryCards,
  getInventoryCharts,
} from "@dashboard/shared/services/dashboard-inventory.service";

export function useInventoryCards(range: DashboardDateRange) {
  return useQuery({
    queryKey: ["dashboard", "inventory", "cards", range.preset, range.from, range.to],
    queryFn: () => getInventoryCards(range),
  });
}

export function useInventoryCharts(range: DashboardDateRange) {
  return useQuery({
    queryKey: ["dashboard", "inventory", "charts", range.preset, range.from, range.to],
    queryFn: () => getInventoryCharts(range),
  });
}
