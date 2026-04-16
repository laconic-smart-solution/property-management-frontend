import { bookingsClient } from "@repo/booking-reservation";
import type {
  AnalyticsApiEnvelope,
  AnalyticsDashboardDto,
  AnalyticsOverviewDto,
  AnalyticsOverviewRequest,
} from "../types/book-analytics-api.types";

export const bookAnalyticsService = {
  dashboard: async (body: AnalyticsOverviewRequest): Promise<AnalyticsDashboardDto> => {
    const res = await bookingsClient.post<AnalyticsApiEnvelope<AnalyticsDashboardDto>>(
      "/analytics/dashboard",
      body,
    );
    return res.data.data;
  },

  overview: async (body: AnalyticsOverviewRequest): Promise<AnalyticsOverviewDto> => {
    const res = await bookingsClient.post<AnalyticsApiEnvelope<AnalyticsOverviewDto>>(
      "/analytics/overview",
      body,
    );
    return res.data.data;
  },
};
