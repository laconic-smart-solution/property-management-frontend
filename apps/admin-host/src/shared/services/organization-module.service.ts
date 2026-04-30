import { organizationDirectoryClient } from "@/shared/api/organization-directory-client";
import type {
  ModulePageRequest,
  OrganizationModuleDto,
  OrganizationModulePageRequest,
  PageMetaDto,
  RbacModuleDto,
} from "@/shared/types/rbac-module.types";

type ApiEnvelope<T, M = unknown> = {
  success: boolean;
  message?: string;
  data: T;
  meta?: M;
};

function unwrapList<T, M = PageMetaDto>(res: {
  data: ApiEnvelope<T, M>;
}): { data: T; meta?: M } {
  if (res.data.success === false) {
    throw new Error(res.data.message ?? "Request failed");
  }
  return { data: res.data.data, meta: res.data.meta };
}

const MODULE_PAGE_SIZE = 200;

export const organizationModuleService = {
  pageModules: async (
    body: ModulePageRequest,
  ): Promise<{ items: RbacModuleDto[]; meta?: PageMetaDto }> => {
    const res = await organizationDirectoryClient.post<
      ApiEnvelope<RbacModuleDto[], PageMetaDto>
    >("/module/pageable", body);
    const { data, meta } = unwrapList(res);
    const items = Array.isArray(data) ? data : [];
    return { items, meta };
  },

  /** `POST /organization-modules/pageable`. */
  pageOrganizationModules: async (
    body: OrganizationModulePageRequest,
  ): Promise<{ items: OrganizationModuleDto[]; meta?: PageMetaDto }> => {
    const res = await organizationDirectoryClient.post<
      ApiEnvelope<OrganizationModuleDto[], PageMetaDto>
    >("/organization-modules/pageable", {
      pageNumber: body.pageNumber ?? 1,
      pageSize: body.pageSize ?? 20,
      // sortBy: body.sortBy ?? "moduleName",
      sortOrder: body.sortOrder ?? "ASC",
      filter: body.filter ?? {},
    });
    const { data, meta } = unwrapList(res);
    const items = Array.isArray(data) ? data : [];
    return { items, meta };
  },

  /** All org↔module rows for one organization (pages until done). */
  listOrganizationModuleAssignments: async (
    organizationId: number,
  ): Promise<OrganizationModuleDto[]> => {
    const all: OrganizationModuleDto[] = [];
    let pageNumber = 1;
    let totalPages = 1;
    do {
      const { items, meta } =
        await organizationModuleService.pageOrganizationModules({
          pageNumber,
          pageSize: MODULE_PAGE_SIZE,
          // sortBy: "moduleName",
          sortOrder: "ASC",
          filter: { organizationId },
        });
      all.push(...items);
      totalPages = Math.max(1, meta?.totalPages ?? 1);
      pageNumber += 1;
    } while (pageNumber <= totalPages);
    return all;
  },

  /**
   * All modules for an org via `POST /module/pageable` with `filter.organizationId`
   * (each row includes `associated` per OpenAPI `RbacModuleDto`).
   */
  listModulesForOrganization: async (
    organizationId: number,
  ): Promise<RbacModuleDto[]> => {
    const all: RbacModuleDto[] = [];
    let pageNumber = 1;
    let totalPages = 1;
    do {
      const { items, meta } = await organizationModuleService.pageModules({
        pageNumber,
        pageSize: MODULE_PAGE_SIZE,
        sortBy: "name",
        sortOrder: "ASC",
        filter: { organizationId },
      });
      all.push(...items);
      totalPages = Math.max(1, meta?.totalPages ?? 1);
      pageNumber += 1;
    } while (pageNumber <= totalPages);
    return all;
  },

  /**
   * `PUT /organization-modules` — replace org’s module list (`moduleIds` must be non-empty per OpenAPI).
   */
  replaceOrganizationModules: async (
    organizationId: number,
    moduleIds: number[],
  ): Promise<OrganizationModuleDto[]> => {
    if (moduleIds.length === 0) {
      throw new Error("At least one module must remain selected.");
    }
    const res = await organizationDirectoryClient.put<
      ApiEnvelope<OrganizationModuleDto[]>
    >("/organization-modules", { organizationId, moduleIds });
    if (res.data.success === false) {
      throw new Error(res.data.message ?? "Request failed");
    }
    const data = res.data.data;
    return Array.isArray(data) ? data : [];
  },

  createOrganizationModules: async (
    organizationId: number,
    moduleIds: number[],
  ): Promise<void> => {
    if (moduleIds.length === 0) return;
    const res = await organizationDirectoryClient.post<ApiEnvelope<unknown>>(
      "/organization-modules",
      { organizationId, moduleIds },
    );
    if (res.data.success === false) {
      throw new Error(res.data.message ?? "Request failed");
    }
  },
};
