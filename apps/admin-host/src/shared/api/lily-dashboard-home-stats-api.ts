import { lilyDashboardClient } from "@/shared/api/lily-dashboard-client";
import type { LilyBillingApiResponse } from "@/shared/api/lily-tax-invoice-api";

export type DashboardHomeStatsTotal = {
  total?: number | null;
};

export type DashboardHomeStats = {
  analytics?: {
    revenue?: number | null;
    bookings?: number | null;
    openTickets?: number | null;
  } | null;
  property?: {
    occupancyRatePercent?: number | null;
    occupiedUnits?: number | null;
    totalUnits?: number | null;
  } | null;
  bookings?: {
    total?: number | null;
    pending?: number | null;
    revenue?: number | string | null;
  } | null;
  users?: DashboardHomeStatsTotal | null;
  organizations?: DashboardHomeStatsTotal | null;
  serviceOffers?: DashboardHomeStatsTotal | null;
  serviceContracts?: DashboardHomeStatsTotal | null;
  holdingDeposits?: DashboardHomeStatsTotal | null;
  rentalContracts?: DashboardHomeStatsTotal | null;
  billing?: {
    invoices?: number | null;
    overdue?: number | null;
    revenue?: number | string | null;
  } | null;
  maintenance?: {
    total?: number | null;
    pending?: number | null;
    inProgress?: number | null;
  } | null;
  communications?: DashboardHomeStatsTotal | null;
  documents?: DashboardHomeStatsTotal | null;
  forms?: DashboardHomeStatsTotal | null;
  roles?: DashboardHomeStatsTotal | null;
};

/** `GET /api/v1/dashboard/home-stats` */
export async function getDashboardHomeStats(): Promise<DashboardHomeStats> {
  const res = await lilyDashboardClient.get<
    LilyBillingApiResponse<DashboardHomeStats>
  >("/home-stats");
  const payload = res.data;
  if (!payload.success || !payload.data) {
    throw new Error(payload.message || "Failed to load dashboard home stats");
  }
  return payload.data;
}
