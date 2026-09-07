/**
 * Stand-in for a real customer/organization list endpoint. Once the backend
 * exposes one, replace this with a query hook the same way `dashboard.mock.ts`
 * is meant to be replaced — `ALL_CUSTOMERS_VALUE` stays the sentinel meaning
 * "aggregate across every customer."
 */
export const ALL_CUSTOMERS_VALUE = "all";

export type DashboardCustomerOption = { id: string; name: string };

export const DASHBOARD_CUSTOMERS_MOCK: DashboardCustomerOption[] = [
  { id: "cust-1", name: "Siam Ventures Co., Ltd." },
  { id: "cust-2", name: "Bangkok Coworks" },
  { id: "cust-3", name: "Lotus Property Group" },
  { id: "cust-4", name: "Riverside Residences" },
];
