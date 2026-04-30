export type RbacModuleDto = {
  id: number;
  name: string;
  description?: string;
};

export type ModulePageFilter = {
  name?: string;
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

/** `OrganizationModuleDto` — row from `POST /organization-modules/pageable`. */
export type OrganizationModuleDto = {
  id: number;
  organizationId?: number;
  moduleId?: number;
  moduleName?: string;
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
