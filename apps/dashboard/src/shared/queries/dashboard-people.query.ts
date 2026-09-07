import { useQuery } from "@tanstack/react-query";
import type { DashboardDateRange } from "@dashboard/shared/lib/dashboard-date-range";
import { getPeopleCards, getPeopleCharts } from "@dashboard/shared/services/dashboard-people.service";

export function usePeopleCards(range: DashboardDateRange) {
  return useQuery({
    queryKey: ["dashboard", "people", "cards", range.preset, range.from, range.to],
    queryFn: () => getPeopleCards(range),
  });
}

export function usePeopleCharts(range: DashboardDateRange) {
  return useQuery({
    queryKey: ["dashboard", "people", "charts", range.preset, range.from, range.to],
    queryFn: () => getPeopleCharts(range),
  });
}
