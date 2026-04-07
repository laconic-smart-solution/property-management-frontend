/**
 * Stable IDs for admin feature modules. Backend should return the same strings
 * when module authorization is wired to the API.
 */
export const ModuleId = {
  Core: "core",
  PropertyManagement: "property-management",
  Bookings: "bookings",
  Tenants: "tenants",
  Billing: "billing",
  Maintenance: "maintenance",
  Communications: "communications",
  Analytics: "analytics",
  Users: "users",
  Integrations: "integrations",
  Documents: "documents",
} as const;

export type ModuleId = (typeof ModuleId)[keyof typeof ModuleId];

export const ALL_GATED_MODULE_IDS: ModuleId[] = [
  ModuleId.PropertyManagement,
  ModuleId.Bookings,
  ModuleId.Tenants,
  ModuleId.Billing,
  ModuleId.Maintenance,
  ModuleId.Communications,
  ModuleId.Analytics,
  ModuleId.Users,
  ModuleId.Integrations,
  ModuleId.Documents,
];
