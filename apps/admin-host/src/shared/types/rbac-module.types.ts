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
