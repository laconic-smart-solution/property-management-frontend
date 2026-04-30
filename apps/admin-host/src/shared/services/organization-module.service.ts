import { organizationDirectoryClient } from "@/shared/api/organization-directory-client";
import type {
  ModulePageRequest,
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
