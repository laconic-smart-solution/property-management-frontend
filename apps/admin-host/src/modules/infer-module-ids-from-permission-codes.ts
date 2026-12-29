import { ModuleId, type ModuleId as ModuleSlug } from "./module-ids";

/**
 * First segment of Lily permission `code` (e.g. `documents.file.upload` → `documents`)
 * mapped to admin-host {@link ModuleId} for sidebar / route gating.
 */
const PERMISSION_PREFIX_TO_MODULE: Record<string, ModuleSlug> = {
  "property-management": ModuleId.PropertyManagement,
  bookings: ModuleId.Bookings,
  tenants: ModuleId.Tenants,
  maintenance: ModuleId.Maintenance,
  communications: ModuleId.Communications,
  analytics: ModuleId.Analytics,
  billing: ModuleId.Billing,
  documents: ModuleId.Documents,
  /** Lily "Users" module — `/tenants` members and directory. */
  users: ModuleId.Tenants,
  organizations: ModuleId.Organizations,
  integrations: ModuleId.Integrations,
  "service-offer": ModuleId.ServiceOffer,
  "contract-agreement": ModuleId.ContractAgreement,
  "holding-deposit-agreement": ModuleId.HoldingDepositAgreement,
  "rental-service": ModuleId.RentalService,
  "additional-form": ModuleId.AdditionalForms,
  /** Lily "User Access Control" — roles at `/users/roles`. */
  "user-access-control": ModuleId.Users,
};

/**
 * Derive which product modules the user may access from effective permission codes.
 */
export function inferModuleIdsFromPermissionCodes(
  codes: ReadonlySet<string>,
): Set<ModuleSlug> {
  const out = new Set<ModuleSlug>();
  for (const code of codes) {
    if (
      code.startsWith("holding-deposit-agreement.") ||
      code.startsWith("contract-agreement.holding-deposit.")
    ) {
      out.add(ModuleId.HoldingDepositAgreement);
      continue;
    }
    if (code.startsWith("billing.report.")) {
      out.add(ModuleId.Reports);
      continue;
    }
    const i = code.indexOf(".");
    const prefix = (i === -1 ? code : code.slice(0, i)).trim();
    if (!prefix) continue;
    const mod = PERMISSION_PREFIX_TO_MODULE[prefix];
    if (mod) out.add(mod);
  }
  return out;
}
