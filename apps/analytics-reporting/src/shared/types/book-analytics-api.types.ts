export type AnalyticsApiEnvelope<T> = {
  success: boolean;
  message: string;
  data: T;
};

export type AnalyticsKpiMetric = {
  value: number;
  change: number;
  sparkline: number[];
};

export type AnalyticsOverviewKpis = {
  totalRevenue: AnalyticsKpiMetric;
  totalBookings: AnalyticsKpiMetric;
  activeTenants: AnalyticsKpiMetric;
  tenantRetention?: AnalyticsKpiMetric;
};

export type AnalyticsTodayOps = {
  checkInsToday: number;
  checkOutsToday: number;
  inHouseGuests: number;
  pendingBookings: number;
  openTickets: number;
  overduePayments: number;
  unreadSupport?: number;
};

export type AnalyticsTrendPoint = {
  date: string;
  revenue: number;
  previousRevenue: number;
  bookings: number;
};

export type AnalyticsBookingSource = {
  source: string;
  value: number;
};

export type AnalyticsTopUnit = {
  unit: string;
  revenue: number;
};

export type AnalyticsOverviewDto = {
  kpis: AnalyticsOverviewKpis;
  todayOps: AnalyticsTodayOps;
  revenueTrend: AnalyticsTrendPoint[];
  bookingSources: AnalyticsBookingSource[];
  topUnits: AnalyticsTopUnit[];
};

export type AnalyticsOverviewRequest = {
  startDate: string;
  endDate: string;
  comparePrevious: boolean;
  timeZone?: string;
};

export type AnalyticsReportExportRequest = {
  startDate: string;
  endDate: string;
  projectId?: number;
};

export type AnalyticsLabelValue = {
  label: string;
  value: number;
};

export type AnalyticsScatterPoint = {
  x: number;
  y: number;
};

export type AnalyticsRevenueDto = {
  totalRevenue: number;
  totalRevenueChange: number;
  averagePerUnit: number;
  outstanding: number;
  ytdGrowth: number;
  revenueByProject: AnalyticsLabelValue[];
  revenueScatter: AnalyticsScatterPoint[];
  outstandingBuckets: AnalyticsLabelValue[];
};

export type AnalyticsTopCustomer = {
  name: string;
  bookings: number;
  spent: number;
  lastBooked: string | null;
};

export type AnalyticsBookingsDto = {
  totalBookings: number;
  totalBookingsChange: number;
  averageDurationDays: number;
  cancellationRate: number;
  repeatRate: number;
  directBookingShare?: number;
  holdingDepositConversionRate?: number;
  bookingVolume: AnalyticsLabelValue[];
  bookingSources: AnalyticsBookingSource[];
  topCustomers: AnalyticsTopCustomer[];
};

export type AnalyticsReportTemplate = {
  id: string;
  name: string;
  description: string;
};

export type AnalyticsRecentReport = {
  name: string;
  generatedBy: string;
  generatedAt: string;
};

export type AnalyticsReportsDto = {
  templates: AnalyticsReportTemplate[];
  recentReports: AnalyticsRecentReport[];
};

export type AnalyticsActivityFeedItem = {
  type: "success" | "danger" | "info" | "neutral" | string;
  at: string;
  text: string;
};

export type AnalyticsDashboardDto = {
  overview: AnalyticsOverviewDto;
  revenue: AnalyticsRevenueDto;
  bookings: AnalyticsBookingsDto;
  reports: AnalyticsReportsDto;
  activityFeed: AnalyticsActivityFeedItem[];
};
