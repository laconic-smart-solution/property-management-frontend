import type { ModuleId } from "@/modules";

/** Display metric on a home module card (derived from API-shaped payloads). */
export type HomeModuleMetric = {
  key: string;
  label: string;
  value: number | string;
  format?: "number" | "currency" | "percent";
};

/**
 * Raw summary payloads mirror current backend summary / pageable meta shapes
 * so dummy → live API swap is a fetch + map, not a remodel.
 */
export type AnalyticsOverviewSummaryPayload = {
  kpis: {
    totalRevenue: { value: number; change: number };
    totalBookings: { value: number; change: number };
    activeTenants: { value: number; change: number };
  };
  todayOps: {
    checkInsToday: number;
    checkOutsToday: number;
    pendingBookings: number;
    openTickets: number;
    overduePayments: number;
  };
};

/** Aligns with `OccupancyLiveResponseDto.portfolio` (+ MoM change). */
export type OccupancyLiveSummaryPayload = {
  portfolio: {
    totalUnits: number;
    occupiedUnits: number;
    occupancyRatePercent: number;
  };
  monthOverMonth: {
    changePercentPoints: number | null;
  };
};

/** Aligns with `ReservationSummaryDto` / customer-booking summary. */
export type ReservationSummaryPayload = {
  totalBookings: number;
  pending: number;
  checkedIn: number;
  revenue: number;
};

/** Aligns with `TaxInvoiceSummary`. */
export type TaxInvoiceSummaryPayload = {
  totalInvoices: number;
  pending: number;
  paid: number;
  dueSoon: number;
  overdue: number;
  recurringCount: number;
  revenue: number;
};

/** Aligns with `MaintenanceTicketSummary`. */
export type MaintenanceTicketSummaryPayload = {
  total: number;
  pending: number;
  inProgress: number;
  resolved: number;
  awaitingCustomerConfirmation: number;
  approved: number;
};

/**
 * List modules without a dedicated summary endpoint — use pageable `meta.totalElements`
 * (and optional filtered counts using the same pageable API later).
 */
export type PageableTotalSummaryPayload = {
  totalElements: number;
  /** Extra counts that can be produced via filtered pageable calls. */
  buckets?: Record<string, number>;
};

export type HomeModuleSummaryPayload =
  | { kind: "analytics-overview"; data: AnalyticsOverviewSummaryPayload }
  | { kind: "occupancy-live"; data: OccupancyLiveSummaryPayload }
  | { kind: "reservation-summary"; data: ReservationSummaryPayload }
  | { kind: "tax-invoice-summary"; data: TaxInvoiceSummaryPayload }
  | { kind: "maintenance-ticket-summary"; data: MaintenanceTicketSummaryPayload }
  | { kind: "pageable-total"; data: PageableTotalSummaryPayload };

export type HomeModuleSummary = {
  moduleId: ModuleId;
  /** API-shaped source — replace with live fetch result later. */
  payload: HomeModuleSummaryPayload;
  /** Metrics shown on the card face (2–3 items). */
  metrics: HomeModuleMetric[];
};
