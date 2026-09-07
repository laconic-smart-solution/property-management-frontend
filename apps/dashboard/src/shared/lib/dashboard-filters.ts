import { ALL_CUSTOMERS_VALUE } from "@dashboard/shared/lib/dashboard-customers.mock";
import { buildDashboardDateRange, type DashboardDateRange } from "@dashboard/shared/lib/dashboard-date-range";

export type DashboardFilters = {
  range: DashboardDateRange;
  /** {@link ALL_CUSTOMERS_VALUE} or a specific customer id. */
  customerId: string;
};

export function defaultDashboardFilters(): DashboardFilters {
  return { range: buildDashboardDateRange("monthly"), customerId: ALL_CUSTOMERS_VALUE };
}
