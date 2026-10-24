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

export type LilyUserPageRequest = {
  pageNumber?: number;
  pageSize?: number;
  sortBy?: string;
  sortOrder?: "ASC" | "DESC";
  filter?: LilyUserPageFilter;
};
