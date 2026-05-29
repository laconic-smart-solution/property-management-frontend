/** Lily `ApiResponse<T>` envelope (subset). */
export type LilyApiResponse<T> = {
  success: boolean;
  code: number;
  message: string;
  data: T | null;
  meta?: unknown;
};

export type PageMeta = {
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
};

export type RoleSummaryDto = {
  id: number;
  name: string;
  systemRole: boolean;
  createdAt?: string;
};

export type RbacModuleDto = {
  id: number;
  name: string;
  description: string | null;
  /** Set when listing modules scoped to an organization. */
  associated?: boolean;
};

export type RbacPermissionDto = {
  id: number;
  name: string;
  description: string | null;
  code: string | null;
  assignedToRole?: boolean | null;
};

export type RoleDetailDto = {
  id: number;
  name: string;
  systemRole: boolean;
  organizationId?: number | null;
  permissionIds: number[];
  modules: RbacModuleDto[];
  modulesPage: PageMeta | null;
};

export type RolePageRequest = {
  pageNumber: number;
  pageSize: number;
  sortBy?: string;
  sortOrder?: "ASC" | "DESC";
  filter: {
    organizationId?: number | null;
    name?: string;
    systemRole?: boolean | null;
  };
};
