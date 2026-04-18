import { bookingsClient } from "@repo/booking-reservation";
import type {
  AnalyticsApiEnvelope,
  AnalyticsDashboardDto,
  AnalyticsOverviewDto,
  AnalyticsOverviewRequest,
  AnalyticsReportExportRequest,
} from "../types/book-analytics-api.types";

type ExportTemplateId = "booking-history" | "maintenance-summary";
type ExportFormat = "PDF" | "EXCEL";

export type AnalyticsReportExportResult = {
  blob: Blob;
  fileName: string;
};

function parseFileNameFromDisposition(disposition: string | null | undefined): string | null {
  if (!disposition) return null;
  const utf8Match = disposition.match(/filename\*=UTF-8''([^;]+)/i);
  if (utf8Match?.[1]) return decodeURIComponent(utf8Match[1].trim());
  const basicMatch = disposition.match(/filename="?([^"]+)"?/i);
  if (basicMatch?.[1]) return basicMatch[1].trim();
  return null;
}

function resolveExportPath(templateId: ExportTemplateId, format: ExportFormat): string {
  if (templateId === "booking-history") {
    return format === "PDF"
      ? "/analytics/reports/booking-history/pdf"
      : "/analytics/reports/booking-history/excel";
  }
  return format === "PDF"
    ? "/analytics/reports/maintenance-summary/pdf"
    : "/analytics/reports/maintenance-summary/excel";
}

function fallbackFileName(templateId: ExportTemplateId, format: ExportFormat): string {
  return `${templateId}.${format === "PDF" ? "pdf" : "xlsx"}`;
}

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

  exportReport: async (
    templateId: ExportTemplateId,
    format: ExportFormat,
    body: AnalyticsReportExportRequest,
  ): Promise<AnalyticsReportExportResult> => {
    const path = resolveExportPath(templateId, format);
    const res = await bookingsClient.post<Blob>(path, body, {
      responseType: "blob",
    });
    const disposition = res.headers["content-disposition"];
    return {
      blob: res.data,
      fileName:
        parseFileNameFromDisposition(
          typeof disposition === "string" ? disposition : undefined,
        ) ?? fallbackFileName(templateId, format),
    };
  },
};
