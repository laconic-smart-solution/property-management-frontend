import { ModuleId } from "@/modules";
import type { HomeModuleSummary } from "@/features/home/home-module-summary.types";
import { buildHomeModuleSummary } from "@/features/home/home-module-summary.map";

/**
 * Optimistic seeds shown instantly while live summary queries resolve.
 * Same payload kinds as {@link fetchHomeModuleSummary} so layout stays stable.
 */
export const DUMMY_HOME_MODULE_SUMMARIES: Partial<
  Record<ModuleId, HomeModuleSummary>
> = {
  [ModuleId.Analytics]: buildHomeModuleSummary(ModuleId.Analytics, {
    kind: "analytics-overview",
    data: {
      kpis: {
        totalRevenue: { value: 1284500, change: 8.2 },
        totalBookings: { value: 342, change: 4.1 },
        activeTenants: { value: 186, change: 1.5 },
      },
      todayOps: {
        checkInsToday: 12,
        checkOutsToday: 9,
        pendingBookings: 17,
        openTickets: 8,
        overduePayments: 5,
      },
    },
  }),
  [ModuleId.PropertyManagement]: buildHomeModuleSummary(
    ModuleId.PropertyManagement,
    {
      kind: "occupancy-live",
      data: {
        portfolio: {
          totalUnits: 420,
          occupiedUnits: 361,
          occupancyRatePercent: 85.95,
        },
        monthOverMonth: { changePercentPoints: 1.4 },
      },
    },
  ),
  [ModuleId.Bookings]: buildHomeModuleSummary(ModuleId.Bookings, {
    kind: "reservation-summary",
    data: {
      totalBookings: 128,
      pending: 14,
      checkedIn: 39,
      revenue: 286000,
    },
  }),
  [ModuleId.Tenants]: buildHomeModuleSummary(ModuleId.Tenants, {
    kind: "pageable-total",
    data: { totalElements: 214 },
  }),
  [ModuleId.Organizations]: buildHomeModuleSummary(ModuleId.Organizations, {
    kind: "pageable-total",
    data: { totalElements: 6 },
  }),
  [ModuleId.ServiceOffer]: buildHomeModuleSummary(ModuleId.ServiceOffer, {
    kind: "pageable-total",
    data: { totalElements: 48 },
  }),
  [ModuleId.ContractAgreement]: buildHomeModuleSummary(
    ModuleId.ContractAgreement,
    {
      kind: "pageable-total",
      data: { totalElements: 63 },
    },
  ),
  [ModuleId.HoldingDepositAgreement]: buildHomeModuleSummary(
    ModuleId.HoldingDepositAgreement,
    {
      kind: "pageable-total",
      data: { totalElements: 29 },
    },
  ),
  [ModuleId.RentalService]: buildHomeModuleSummary(ModuleId.RentalService, {
    kind: "pageable-total",
    data: { totalElements: 74 },
  }),
  [ModuleId.Billing]: buildHomeModuleSummary(ModuleId.Billing, {
    kind: "tax-invoice-summary",
    data: {
      totalInvoices: 156,
      pending: 22,
      paid: 118,
      dueSoon: 9,
      overdue: 7,
      recurringCount: 34,
      revenue: 942500,
    },
  }),
  [ModuleId.Maintenance]: buildHomeModuleSummary(ModuleId.Maintenance, {
    kind: "maintenance-ticket-summary",
    data: {
      total: 47,
      pending: 11,
      awaitingCustomerConfirmation: 4,
      approved: 6,
      inProgress: 9,
      resolved: 17,
    },
  }),
  [ModuleId.Communications]: buildHomeModuleSummary(ModuleId.Communications, {
    kind: "pageable-total",
    data: { totalElements: 32 },
  }),
  [ModuleId.Documents]: buildHomeModuleSummary(ModuleId.Documents, {
    kind: "pageable-total",
    data: { totalElements: 891 },
  }),
  [ModuleId.AdditionalForms]: buildHomeModuleSummary(ModuleId.AdditionalForms, {
    kind: "pageable-total",
    data: { totalElements: 15 },
  }),
  [ModuleId.Users]: buildHomeModuleSummary(ModuleId.Users, {
    kind: "pageable-total",
    data: { totalElements: 58 },
  }),
};

export function getDummyHomeModuleSummary(
  moduleId: ModuleId,
): HomeModuleSummary | undefined {
  return DUMMY_HOME_MODULE_SUMMARIES[moduleId];
}

export { formatHomeMetricValue } from "@/features/home/home-module-summary.map";
