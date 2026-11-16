/** `POST /users` — aligns with OpenAPI `LilyUserCreateRequest`. */
export type LilyUserCreateRequest = {
  roleId: number;
  organizationId?: number;
  email: string;
  username?: string;
  password?: string;
  firstName?: string;
  lastName?: string;
  authServerUserId?: string;
  profilePhotoUrl?: string;
  phoneNumber?: string;
  address?: string;
  tenantTaxId?: string;
  tenantCompanyName?: string;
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

export type LilyUserFilter = {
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
  filter?: LilyUserFilter;
};

export type LilyAddUserToOrganizationRequest = {
  organizationId: number;
  roleId: number;
  userId: number;
};

export type LilyUserUpdateRoleRequest = {
  roleId: number;
  organizationId?: number;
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

export type LilyUserChangeCredentialsRequest = {
  newEmail?: string;
  newUsername?: string;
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
  eSignImageUrl?: string | null;
};

export type LilyUserProfileUpdateRequest = {
  departmentId?: number;
  phoneNumber?: string;
  address?: string;
  passportNo?: string;
  nationality?: string;
  maintenanceWorkingHour?: number;
  tenantCompanyName?: string;
  tenantCompanyRegisNo?: string;
  tenantTaxId?: string;
  tenantCompanyContactPersonName?: string;
  tenantCompanyContactPhNo?: string;
  tenantBillingAddress?: string;
  eSignImageUrl?: string;
};

export type LilyUserRoleAssignmentDto = {
  id: number;
  createdAt?: string;
  updatedAt?: string;
  userId?: number;
  organizationId?: number;
  roleId?: number;
  roleName?: string;
};

