import { bookingService, bookingsClient } from "@repo/booking-reservation";
import { propertyManagementClient } from "@repo/property-management";
import { createContractApis } from "@repo/contract";
import { createRentalContractApis } from "@repo/rental-contract";
import { ModuleId, type ModuleId as ModuleIdType } from "@/modules";
import type { HomeModuleSummary } from "@/features/home/home-module-summary.types";
import {
  buildHomeModuleSummary,
  toFiniteNumber,
} from "@/features/home/home-module-summary.map";
import { getDummyHomeModuleSummary } from "@/features/home/home-module-summary.dummy";
import { postTaxInvoiceSummary } from "@/shared/api/lily-tax-invoice-api";
import { organizationService } from "@/shared/services/organization.service";
import { postLilyUsersPageable } from "@/shared/api/lily-users-api";
import { postMaintenanceTicketsSummary } from "@maintenance-service/shared/services/maintenance-ticket.service";
import { svoPageable } from "@service-offer/shared/api/svo-lily-api";
import { pageHoldingDeposits } from "@contract-agreement/shared/api/holding-deposit-api";
import { postRolesPageable } from "@role-and-permission/shared/api/lily-rbac-api";
import { commAnnouncementService } from "@communication-notification/shared/services/comm-announcement.service";
import { readOrganizationIdFromCookie } from "@repo/auth-shared";
import { getSessionUserNumericId, isSessionAdmin } from "@/shared/auth/session-user-id";

type AnalyticsOverviewDto = {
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
    inHouseGuests?: number;
  };
};

type OccupancyLiveDto = {
  portfolio: {
    totalUnits: number;
    occupiedUnits: number;
    occupancyRatePercent: number;
  };
  monthOverMonth?: {
    changePercentPoints?: number | null;
  };
};

function isoDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

function defaultAnalyticsRange(): { startDate: string; endDate: string } {
  const end = new Date();
  const start = new Date();
  start.setDate(end.getDate() - 29);
  return { startDate: isoDate(start), endDate: isoDate(end) };
}

function pageableTotal(
  moduleId: ModuleIdType,
  totalElements: number,
  buckets?: Record<string, number>,
): HomeModuleSummary {
  return buildHomeModuleSummary(moduleId, {
    kind: "pageable-total",
    data: { totalElements, buckets },
  });
}

async function fetchAnalyticsOverview(): Promise<HomeModuleSummary> {
  const { startDate, endDate } = defaultAnalyticsRange();
  const res = await bookingsClient.post<{
    success?: boolean;
    data: AnalyticsOverviewDto;
  }>("/analytics/overview", {
    startDate,
    endDate,
    comparePrevious: true,
    timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone ?? "UTC",
  });
  const data = res.data.data;
  return buildHomeModuleSummary(ModuleId.Analytics, {
    kind: "analytics-overview",
    data: {
      kpis: {
        totalRevenue: {
          value: toFiniteNumber(data.kpis.totalRevenue.value),
          change: toFiniteNumber(data.kpis.totalRevenue.change),
        },
        totalBookings: {
          value: toFiniteNumber(data.kpis.totalBookings.value),
          change: toFiniteNumber(data.kpis.totalBookings.change),
        },
        activeTenants: {
          value: toFiniteNumber(data.kpis.activeTenants.value),
          change: toFiniteNumber(data.kpis.activeTenants.change),
        },
      },
      todayOps: {
        checkInsToday: toFiniteNumber(data.todayOps.checkInsToday),
        checkOutsToday: toFiniteNumber(data.todayOps.checkOutsToday),
        pendingBookings: toFiniteNumber(data.todayOps.pendingBookings),
        openTickets: toFiniteNumber(data.todayOps.openTickets),
        overduePayments: toFiniteNumber(data.todayOps.overduePayments),
      },
    },
  });
}

async function fetchOccupancyLive(): Promise<HomeModuleSummary> {
  const res = await propertyManagementClient.get<{
    success?: boolean;
    data: OccupancyLiveDto;
  }>("/occupancy/live");
  const data = res.data.data;
  return buildHomeModuleSummary(ModuleId.PropertyManagement, {
    kind: "occupancy-live",
    data: {
      portfolio: {
        totalUnits: toFiniteNumber(data.portfolio.totalUnits),
        occupiedUnits: toFiniteNumber(data.portfolio.occupiedUnits),
        occupancyRatePercent: toFiniteNumber(data.portfolio.occupancyRatePercent),
      },
      monthOverMonth: {
        changePercentPoints:
          data.monthOverMonth?.changePercentPoints != null
            ? toFiniteNumber(data.monthOverMonth.changePercentPoints)
            : null,
      },
    },
  });
}

async function fetchBookingsSummary(): Promise<HomeModuleSummary> {
  const summary = await bookingService.postCustomerBookingAdminSummary({});
  return buildHomeModuleSummary(ModuleId.Bookings, {
    kind: "reservation-summary",
    data: {
      totalBookings: toFiniteNumber(summary.total_bookings),
      pending: toFiniteNumber(summary.pending),
      checkedIn: toFiniteNumber(summary.checked_in),
      revenue: toFiniteNumber(summary.revenue),
    },
  });
}

async function fetchBillingSummary(): Promise<HomeModuleSummary> {
  const summary = await postTaxInvoiceSummary({ filter: {} });
  return buildHomeModuleSummary(ModuleId.Billing, {
    kind: "tax-invoice-summary",
    data: {
      totalInvoices: toFiniteNumber(summary.totalInvoices),
      pending: toFiniteNumber(summary.pending),
      paid: toFiniteNumber(summary.paid),
      dueSoon: toFiniteNumber(summary.dueSoon),
      overdue: toFiniteNumber(summary.overdue),
      recurringCount: toFiniteNumber(summary.recurringCount),
      revenue: toFiniteNumber(summary.revenue),
    },
  });
}

async function fetchMaintenanceSummary(): Promise<HomeModuleSummary> {
  const summary = await postMaintenanceTicketsSummary({});
  return buildHomeModuleSummary(ModuleId.Maintenance, {
    kind: "maintenance-ticket-summary",
    data: {
      total: summary.total,
      pending: summary.pending,
      awaitingCustomerConfirmation: summary.awaitingCustomerConfirmation,
      approved: summary.approved,
      inProgress: summary.inProgress,
      resolved: summary.resolved,
    },
  });
}

async function fetchOrganizationsTotal(): Promise<HomeModuleSummary> {
  const admin = isSessionAdmin();
  const userId = getSessionUserNumericId();
  const filter =
    !admin && userId != null ? { currentUserId: userId } : undefined;
  const { meta, items } = await organizationService.page({
    pageNumber: 1,
    pageSize: 1,
    sortBy: "name",
    sortOrder: "ASC",
    filter,
  });
  return pageableTotal(
    ModuleId.Organizations,
    toFiniteNumber(meta?.totalElements, items.length),
  );
}

async function fetchTenantsTotal(): Promise<HomeModuleSummary> {
  const rawOrg = readOrganizationIdFromCookie();
  const organizationId =
    rawOrg && /^\d+$/.test(rawOrg) ? Number(rawOrg) : null;
  const { meta, items } = await postLilyUsersPageable(
    { pageNumber: 1, pageSize: 1, sortBy: "id", sortOrder: "ASC", filter: {} },
    { organizationId },
  );
  return pageableTotal(
    ModuleId.Tenants,
    toFiniteNumber(meta?.totalElements, items.length),
  );
}

async function fetchServiceOffersTotal(): Promise<HomeModuleSummary> {
  const { meta, items } = await svoPageable({
    pageNumber: 1,
    pageSize: 1,
    sortBy: "updatedAt",
    sortOrder: "DESC",
    filter: {},
  });
  return pageableTotal(
    ModuleId.ServiceOffer,
    toFiniteNumber(meta?.totalElements, items.length),
  );
}

async function fetchContractsTotal(): Promise<HomeModuleSummary> {
  const apis = createContractApis();
  const { meta, items } = await apis.listContractsPageable({
    pageNumber: 1,
    pageSize: 1,
  });
  return pageableTotal(
    ModuleId.ContractAgreement,
    toFiniteNumber(meta?.totalElements, items.length),
  );
}

async function fetchHoldingDepositsTotal(): Promise<HomeModuleSummary> {
  const { meta, items } = await pageHoldingDeposits({
    pageNumber: 1,
    pageSize: 1,
  });
  return pageableTotal(
    ModuleId.HoldingDepositAgreement,
    toFiniteNumber(meta?.totalElements, items.length),
  );
}

async function fetchRentalsTotal(): Promise<HomeModuleSummary> {
  const apis = createRentalContractApis();
  const { meta, items } = await apis.listRentalContractsPageable({
    pageNumber: 1,
    pageSize: 1,
  });
  return pageableTotal(
    ModuleId.RentalService,
    toFiniteNumber(meta?.totalElements, items.length),
  );
}

async function fetchCommunicationsTotal(): Promise<HomeModuleSummary> {
  const page = await commAnnouncementService.page({
    pageNumber: 1,
    pageSize: 1,
  });
  return pageableTotal(
    ModuleId.Communications,
    toFiniteNumber(page.totalCount),
  );
}

async function fetchDocumentsTotal(): Promise<HomeModuleSummary> {
  // Documents pageable requires entityType + entityId; no portfolio-wide summary yet.
  const fallback = getDummyHomeModuleSummary(ModuleId.Documents);
  if (fallback) return fallback;
  return pageableTotal(ModuleId.Documents, 0);
}

async function fetchAdditionalFormsTotal(): Promise<HomeModuleSummary> {
  const apis = createContractApis();
  const { meta, items } = await apis.listFormsPageable({
    pageNumber: 1,
    pageSize: 1,
  });
  return pageableTotal(
    ModuleId.AdditionalForms,
    toFiniteNumber(meta?.totalElements, items.length),
  );
}

async function fetchRolesTotal(): Promise<HomeModuleSummary> {
  const rawOrg = readOrganizationIdFromCookie();
  const organizationId =
    rawOrg && /^\d+$/.test(rawOrg) ? Number(rawOrg) : null;
  const { meta, data } = await postRolesPageable({
    pageNumber: 1,
    pageSize: 1,
    filter: { organizationId },
  });
  return pageableTotal(
    ModuleId.Users,
    toFiniteNumber(meta?.totalElements, data.length),
  );
}

/**
 * Live summary for a home module tab card.
 * Failures fall back to optimistic seeds so cards never blank out.
 */
export async function fetchHomeModuleSummary(
  moduleId: ModuleIdType,
): Promise<HomeModuleSummary> {
  try {
    switch (moduleId) {
      case ModuleId.Analytics:
        return await fetchAnalyticsOverview();
      case ModuleId.PropertyManagement:
        return await fetchOccupancyLive();
      case ModuleId.Bookings:
        return await fetchBookingsSummary();
      case ModuleId.Billing:
        return await fetchBillingSummary();
      case ModuleId.Maintenance:
        return await fetchMaintenanceSummary();
      case ModuleId.Organizations:
        return await fetchOrganizationsTotal();
      case ModuleId.Tenants:
        return await fetchTenantsTotal();
      case ModuleId.ServiceOffer:
        return await fetchServiceOffersTotal();
      case ModuleId.ContractAgreement:
        return await fetchContractsTotal();
      case ModuleId.HoldingDepositAgreement:
        return await fetchHoldingDepositsTotal();
      case ModuleId.RentalService:
        return await fetchRentalsTotal();
      case ModuleId.Communications:
        return await fetchCommunicationsTotal();
      case ModuleId.Documents:
        return await fetchDocumentsTotal();
      case ModuleId.AdditionalForms:
        return await fetchAdditionalFormsTotal();
      case ModuleId.Users:
        return await fetchRolesTotal();
      default: {
        const fallback = getDummyHomeModuleSummary(moduleId);
        if (fallback) return fallback;
        return pageableTotal(moduleId, 0);
      }
    }
  } catch {
    const fallback = getDummyHomeModuleSummary(moduleId);
    if (fallback) return fallback;
    return pageableTotal(moduleId, 0);
  }
}
