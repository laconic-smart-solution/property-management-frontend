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

export type LilyUserRoleAssignmentDto = {
  id: number;
  createdAt?: string;
  updatedAt?: string;
  userId?: number;
  organizationId?: number;
  roleId?: number;
  roleName?: string;
};

