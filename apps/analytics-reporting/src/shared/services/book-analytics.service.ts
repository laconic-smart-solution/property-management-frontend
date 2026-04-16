import { bookingsClient } from "@repo/booking-reservation";
import type {
  AnalyticsApiEnvelope,
  AnalyticsOverviewDto,
  AnalyticsOverviewRequest,
} from "../types/book-analytics-api.types";

export const bookAnalyticsService = {
  overview: async (body: AnalyticsOverviewRequest): Promise<AnalyticsOverviewDto> => {
    const res = await bookingsClient.post<AnalyticsApiEnvelope<AnalyticsOverviewDto>>(
      "/analytics/overview",
      body,
    );
    return res.data.data;
  },
};
