import { useEffect, useState } from "react";
import { bookAnalyticsService } from "../services/book-analytics.service";
import type { AnalyticsDashboardDto } from "../types/book-analytics-api.types";

type UseBookAnalyticsDashboardState = {
  data: AnalyticsDashboardDto | null;
  isLoading: boolean;
  error: string | null;
};

function resolveTimeZone() {
  return Intl.DateTimeFormat().resolvedOptions().timeZone ?? "UTC";
}

export function useBookAnalyticsDashboard(
  startDate: string,
  endDate: string,
  comparePrevious: boolean,
) {
  const [state, setState] = useState<UseBookAnalyticsDashboardState>({
    data: null,
    isLoading: true,
    error: null,
  });

  useEffect(() => {
    let active = true;
    setState((prev) => ({ ...prev, isLoading: true, error: null }));

    bookAnalyticsService
      .dashboard({
        startDate,
        endDate,
        comparePrevious,
        timeZone: resolveTimeZone(),
      })
      .then((data) => {
        if (!active) return;
        setState({ data, isLoading: false, error: null });
      })
      .catch((error: unknown) => {
        if (!active) return;
        const message = error instanceof Error ? error.message : "Failed to load analytics";
        setState((prev) => ({ data: prev.data, isLoading: false, error: message }));
      });

    return () => {
      active = false;
    };
  }, [startDate, endDate, comparePrevious]);

  return state;
}
