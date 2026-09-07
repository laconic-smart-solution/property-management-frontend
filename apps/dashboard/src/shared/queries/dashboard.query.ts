import { useQuery } from "@tanstack/react-query";
import type { DashboardFilters } from "@dashboard/shared/lib/dashboard-filters";
import {
  getDashboardCards,
  getDashboardCharts,
} from "@dashboard/shared/services/dashboard.service";

export function useDashboardCards(filters: DashboardFilters) {
  return useQuery({
    queryKey: [
      "dashboard",
      "cards",
      filters.range.preset,
      filters.range.from,
      filters.range.to,
      filters.customerId,
    ],
    queryFn: () => getDashboardCards(filters),
  });
}

export function useDashboardCharts(filters: DashboardFilters) {
  return useQuery({
    queryKey: [
      "dashboard",
      "charts",
      filters.range.preset,
      filters.range.from,
      filters.range.to,
      filters.customerId,
    ],
    queryFn: () => getDashboardCharts(filters),
  });
}
