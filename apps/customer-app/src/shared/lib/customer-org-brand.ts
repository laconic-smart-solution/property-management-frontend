import type { CustomerOrganizationDto } from "@customer-app/shared/types/customer-organization.types";

/** Display name for shell branding (header, footer, document title). */
export function customerOrganizationDisplayName(
  organization: CustomerOrganizationDto,
  organizationCode: string,
): string {
  const n = organization.name?.trim();
  if (n) return n;
  const code = organizationCode?.trim();
  if (code) return code;
  return "Workspace";
}

/** Up to two letters for logo badges; derived from {@link customerOrganizationDisplayName}. */
export function customerOrganizationInitials(displayName: string): string {
  const t = displayName.trim();
  if (!t) return "—";
  const wordParts = t.split(/\s+/).filter(Boolean);
  if (wordParts.length >= 2) {
    const a = wordParts[0]?.[0] ?? "";
    const b = wordParts[1]?.[0] ?? "";
    const pair = (a + b).toUpperCase();
    return pair || t.slice(0, 2).toUpperCase();
  }
  const word = wordParts[0] ?? t;
  if (word.length >= 2) return word.slice(0, 2).toUpperCase();
  return word.toUpperCase();
}
