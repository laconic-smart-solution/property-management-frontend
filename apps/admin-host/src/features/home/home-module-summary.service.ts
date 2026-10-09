import { ModuleId, type ModuleId as ModuleIdType } from "@/modules";
import type { HomeModuleSummary } from "@/features/home/home-module-summary.types";
import {
  buildHomeModuleSummary,
  toFiniteNumber,
} from "@/features/home/home-module-summary.map";
import { getDummyHomeModuleSummary } from "@/features/home/home-module-summary.dummy";
import {
  getDashboardHomeStats,
  type DashboardHomeStats,
} from "@/shared/api/lily-dashboard-home-stats-api";

function pageableTotal(
  moduleId: ModuleIdType,
  totalElements: number,
): HomeModuleSummary {
  return buildHomeModuleSummary(moduleId, {
    kind: "pageable-total",
    data: { totalElements },
  });
}

function totalOf(
  section: { total?: number | null } | null | undefined,
): number {
  return toFiniteNumber(section?.total);
}

/** Map aggregated dashboard DTO → per-module card summaries. */
export function mapDashboardHomeStatsToSummaries(
  stats: DashboardHomeStats,
): Partial<Record<ModuleIdType, HomeModuleSummary>> {
  const analytics = stats.analytics;
  const property = stats.property;
  const bookings = stats.bookings;
  const billing = stats.billing;
  const maintenance = stats.maintenance;

  return {
    [ModuleId.Analytics]: buildHomeModuleSummary(ModuleId.Analytics, {
      kind: "analytics-overview",
      data: {
        kpis: {
          totalRevenue: {
            value: toFiniteNumber(analytics?.revenue),
            change: 0,
          },
          totalBookings: {
            value: toFiniteNumber(analytics?.bookings),
            change: 0,
          },
          activeTenants: { value: 0, change: 0 },
        },
        todayOps: {
          checkInsToday: 0,
          checkOutsToday: 0,
          pendingBookings: 0,
          openTickets: toFiniteNumber(analytics?.openTickets),
          overduePayments: 0,
        },
      },
    }),
    [ModuleId.PropertyManagement]: buildHomeModuleSummary(
      ModuleId.PropertyManagement,
      {
        kind: "occupancy-live",
        data: {
          portfolio: {
            totalUnits: toFiniteNumber(property?.totalUnits),
            occupiedUnits: toFiniteNumber(property?.occupiedUnits),
            occupancyRatePercent: toFiniteNumber(
              property?.occupancyRatePercent,
            ),
          },
          monthOverMonth: { changePercentPoints: null },
        },
      },
    ),
    [ModuleId.Bookings]: buildHomeModuleSummary(ModuleId.Bookings, {
      kind: "reservation-summary",
      data: {
        totalBookings: toFiniteNumber(bookings?.total),
        pending: toFiniteNumber(bookings?.pending),
        checkedIn: 0,
        revenue: toFiniteNumber(bookings?.revenue),
      },
    }),
    [ModuleId.Tenants]: pageableTotal(ModuleId.Tenants, totalOf(stats.users)),
    [ModuleId.Organizations]: pageableTotal(
      ModuleId.Organizations,
      totalOf(stats.organizations),
    ),
    [ModuleId.ServiceOffer]: pageableTotal(
      ModuleId.ServiceOffer,
      totalOf(stats.serviceOffers),
    ),
    [ModuleId.ContractAgreement]: pageableTotal(
      ModuleId.ContractAgreement,
      totalOf(stats.serviceContracts),
    ),
    [ModuleId.HoldingDepositAgreement]: pageableTotal(
      ModuleId.HoldingDepositAgreement,
      totalOf(stats.holdingDeposits),
    ),
    [ModuleId.RentalService]: pageableTotal(
      ModuleId.RentalService,
      totalOf(stats.rentalContracts),
    ),
    [ModuleId.Billing]: buildHomeModuleSummary(ModuleId.Billing, {
      kind: "tax-invoice-summary",
      data: {
        totalInvoices: toFiniteNumber(billing?.invoices),
        pending: 0,
        paid: 0,
        dueSoon: 0,
        overdue: toFiniteNumber(billing?.overdue),
        recurringCount: 0,
        revenue: toFiniteNumber(billing?.revenue),
      },
    }),
    [ModuleId.Maintenance]: buildHomeModuleSummary(ModuleId.Maintenance, {
      kind: "maintenance-ticket-summary",
      data: {
        total: toFiniteNumber(maintenance?.total),
        pending: toFiniteNumber(maintenance?.pending),
        awaitingCustomerConfirmation: 0,
        approved: 0,
        inProgress: toFiniteNumber(maintenance?.inProgress),
        resolved: 0,
      },
    }),
    [ModuleId.Communications]: pageableTotal(
      ModuleId.Communications,
      totalOf(stats.communications),
    ),
    [ModuleId.Documents]: pageableTotal(
      ModuleId.Documents,
      totalOf(stats.documents),
    ),
    [ModuleId.AdditionalForms]: pageableTotal(
      ModuleId.AdditionalForms,
      totalOf(stats.forms),
    ),
    [ModuleId.Users]: pageableTotal(ModuleId.Users, totalOf(stats.roles)),
  };
}

/**
 * Live summaries for all home module cards from one dashboard API call.
 * Failures fall back to optimistic seeds so cards never blank out.
 */
export async function fetchAllHomeModuleSummaries(): Promise<
  Partial<Record<ModuleIdType, HomeModuleSummary>>
> {
  try {
    const stats = await getDashboardHomeStats();
    return mapDashboardHomeStatsToSummaries(stats);
  } catch {
    return {};
  }
}

/**
 * @deprecated Prefer {@link fetchAllHomeModuleSummaries}; kept for single-module fallbacks.
 */
export async function fetchHomeModuleSummary(
  moduleId: ModuleIdType,
): Promise<HomeModuleSummary> {
  const all = await fetchAllHomeModuleSummaries();
  const hit = all[moduleId];
  if (hit) return hit;
  const fallback = getDummyHomeModuleSummary(moduleId);
  if (fallback) return fallback;
  return pageableTotal(moduleId, 0);
}
