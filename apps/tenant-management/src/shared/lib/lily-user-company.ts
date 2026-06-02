import { COMPANY_USER_LAST_NAME } from "@tenant-management/features/users/create-org-user-form.schema";
import type { CustomerTypeDto } from "@tenant-management/shared/types/tnnt-api.types";

export function isCompanyLilyUser(user: {
  lastName?: string | null;
}): boolean {
  return user.lastName?.trim().toUpperCase() === COMPANY_USER_LAST_NAME;
}

export function customerTypeFromLilyUser(user: {
  lastName?: string | null;
}): CustomerTypeDto {
  return isCompanyLilyUser(user) ? "CORPORATE" : "INDIVIDUAL";
}

/** Display name for tenant customer views (strips the COMPANY last-name sentinel). */
export function displayNameFromLilyUser(user: {
  firstName?: string | null;
  lastName?: string | null;
  username?: string | null;
  email?: string | null;
  id?: number;
}): string {
  const first = user.firstName?.trim() ?? "";
  const last = user.lastName?.trim() ?? "";
  if (isCompanyLilyUser(user)) {
    return first || user.username?.trim() || user.email?.trim() || (user.id != null ? `User #${user.id}` : "");
  }
  const full = [first, last].filter(Boolean).join(" ").trim();
  return full || user.username?.trim() || user.email?.trim() || (user.id != null ? `User #${user.id}` : "");
}
