/**
 * Stable IDs for admin feature modules. Backend should return the same strings
 * when module authorization is wired to the API.
 */
export const ModuleId = {
  Core: "core",
  Workspace: "workspace",
  PropertyManagement: "property-management",
  Bookings: "bookings",
  Tenants: "tenants",
  Billing: "billing",
  /** No backend module: needs Billing on the organization plus a `billing.report.*` permission. */
  Reports: "reports",
  Maintenance: "maintenance",
  Communications: "communications",
  Analytics: "analytics",
  Users: "users",
  Integrations: "integrations",
  Documents: "documents",
  AdditionalForms: "additional-forms",
  ServiceOffer: "service-offer",
  Organizations: "organizations",
  ContractAgreement: "contract-agreement",
  HoldingDepositAgreement: "holding-deposit-agreement",
  RentalService: "rental-service",
} as const;

export type ModuleId = (typeof ModuleId)[keyof typeof ModuleId];

export const ALL_GATED_MODULE_IDS: ModuleId[] = [
  ModuleId.Workspace,
  ModuleId.PropertyManagement,
  ModuleId.Bookings,
  ModuleId.Tenants,
  ModuleId.Billing,
  ModuleId.Reports,
  ModuleId.Maintenance,
  ModuleId.Communications,
  ModuleId.Analytics,
  ModuleId.Users,
  ModuleId.Integrations,
  ModuleId.Documents,
  ModuleId.AdditionalForms,
  ModuleId.ServiceOffer,
  ModuleId.Organizations,
  ModuleId.ContractAgreement,
  ModuleId.HoldingDepositAgreement,
  ModuleId.RentalService,
];

/**
 * Full route tree until {@link fetchAllowedModules} resolves. Prevents a reload
 * on a deep link from matching the host `*` redirect to `/` while only `core`
 * is temporarily in the authorization set.
 */
export const ALL_KNOWN_MODULES_FOR_ROUTING: ReadonlySet<string> = new Set([
  ModuleId.Core,
  ...ALL_GATED_MODULE_IDS,
]);
