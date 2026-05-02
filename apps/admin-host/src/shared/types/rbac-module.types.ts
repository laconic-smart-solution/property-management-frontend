export type RbacModuleDto = {
  id: number;
  name: string;
  description?: string;
  /** When `POST /module/pageable` is filtered by `organizationId`, server marks assignment. */
  associated?: boolean;
};

export type ModulePageFilter = {
  name?: string;
  organizationId?: number;
};

export type ModulePageRequest = {
  pageNumber?: number;
  pageSize?: number;
  sortBy?: string;
  sortOrder?: "ASC" | "DESC";
  filter?: ModulePageFilter;
};

export type PageMetaDto = {
  page?: number;
  size?: number;
  totalElements?: number;
  totalPages?: number;
};

/** `OrganizationModuleDto` — row from `POST /organization-modules/pageable` (and PUT body response). */
export type OrganizationModuleDto = {
  id: number;
  organizationId?: number;
  moduleId?: number;
  moduleName?: string;
  /** From pageable: false when mapping row, module, or organization is disabled. */
  associated?: boolean;
};

export type OrganizationModuleFilter = {
  organizationId?: number;
  moduleId?: number;
  moduleName?: string;
};

export type OrganizationModulePageRequest = {
  pageNumber?: number;
  pageSize?: number;
  sortBy?: string;
  sortOrder?: "ASC" | "DESC";
  filter?: OrganizationModuleFilter;
};

/** `PUT /organization-modules` — replace all mappings for an org. */
export type OrganizationModuleUpdateRequest = {
  organizationId: number;
  moduleIds: number[];
};
