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
  occupancyRate: AnalyticsKpiMetric;
  totalBookings: AnalyticsKpiMetric;
  activeTenants: AnalyticsKpiMetric;
};

export type AnalyticsTodayOps = {
  checkInsToday: number;
  checkOutsToday: number;
  inHouseGuests: number;
  pendingBookings: number;
  openTickets: number;
  overduePayments: number;
};

export type AnalyticsTrendPoint = {
  date: string;
  revenue: number;
  previousRevenue: number;
  occupancy: number;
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
