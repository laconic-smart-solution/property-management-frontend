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

  /** `POST /organization-modules/pageable` — mappings filtered e.g. by `organizationId`. */
  pageOrganizationModules: async (
    body: OrganizationModulePageRequest,
  ): Promise<{ items: OrganizationModuleDto[]; meta?: PageMetaDto }> => {
    console.log("pageOrganizationModules", body);
    const res = await organizationDirectoryClient.post<
      ApiEnvelope<OrganizationModuleDto[], PageMetaDto>
    >("/organization-modules/pageable", {
      pageNumber: body.pageNumber ?? 1,
      pageSize: body.pageSize ?? 20,
      sortBy: body.sortBy ?? "moduleName",
      sortOrder: body.sortOrder ?? "ASC",
      filter: body.filter ?? {},
    });
    const { data, meta } = unwrapList(res);
    const items = Array.isArray(data) ? data : [];
    return { items, meta };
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
