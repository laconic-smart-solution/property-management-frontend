/** `POST /api/v1/users` — `LilyUserCreateRequest`. */
export type LilyUserCreateRequest = {
  roleId: number;
  organizationId?: number;
  email: string;
  username?: string;
  password?: string;
  firstName?: string;
  lastName?: string;
  phoneNumber?: string;
  address?: string;
  tenantTaxId?: string;
  tenantCompanyName?: string;
};

/** Jackson may emit `ESignImageUrl` for lombok `getESignImageUrl()`. */
export function lilyProfileESignUrl(
  profile: LilyUserProfileDto | null | undefined,
): string {
  if (!profile) return "";
  const row = profile as LilyUserProfileDto & {
    ESignImageUrl?: string | null;
    esignImageUrl?: string | null;
  };
  return (
    row.eSignImageUrl?.trim() ||
    row.ESignImageUrl?.trim() ||
    row.esignImageUrl?.trim() ||
    ""
  );
}

export type LilyUserProfileDto = {
  id: number;
  createdAt?: string;
  updatedAt?: string;
  userId?: number;
  departmentId?: number;
  phoneNumber?: string | null;
  address?: string | null;
  passportNo?: string | null;
  nationality?: string | null;
  maintenanceWorkingHour?: number | null;
  tenantCompanyName?: string | null;
  tenantCompanyRegisNo?: string | null;
  tenantTaxId?: string | null;
  tenantCompanyContactPersonName?: string | null;
  tenantCompanyContactPhNo?: string | null;
  tenantBillingAddress?: string | null;
  lineId?: string | null;
  lineUserId?: string | null;
  eSignImageUrl?: string | null;
};

export type LilyUserDto = {
  id: number;
  createdAt?: string;
  updatedAt?: string;
  organizationId?: number;
  roleId?: number;
  roleName?: string;
  email?: string;
  username?: string;
  firstName?: string;
  lastName?: string;
  authServerUserId?: string;
  profilePhotoUrl?: string;
};

export type LilyUserPageFilter = {
  organizationId?: number;
  roleId?: number;
  email?: string;
  username?: string;
  firstName?: string;
  lastName?: string;
  authServerUserId?: string;
};

export type LilyUserProfileUpdateRequest = {
  departmentId?: number | null;
  phoneNumber?: string | null;
  address?: string | null;
  passportNo?: string | null;
  nationality?: string | null;
  maintenanceWorkingHour?: number | null;
  tenantCompanyName?: string | null;
  tenantCompanyRegisNo?: string | null;
  tenantTaxId?: string | null;
  tenantCompanyContactPersonName?: string | null;
  tenantCompanyContactPhNo?: string | null;
  tenantBillingAddress?: string | null;
  lineId?: string | null;
  lineUserId?: string | null;
  eSignImageUrl?: string | null;
};

export type LilyUserUpdateRequest = {
  roleId: number;
  organizationId?: number;
  email: string;
  username?: string;
  firstName?: string;
  lastName?: string;
  authServerUserId?: string;
  profilePhotoUrl?: string;
};

export type LilyUserPageRequest = {
  pageNumber?: number;
  pageSize?: number;
  sortBy?: string;
  sortOrder?: "ASC" | "DESC";
  filter?: LilyUserPageFilter;
};
