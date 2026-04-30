import { lilyClient } from "@tenant-management/shared/api/lily-client";
import { X_ORGANIZATION_ID_HEADER } from "@repo/auth-shared";
import type { TnntPageMeta } from "@tenant-management/shared/types/tnnt-api.types";
import type { LilyRoleSummaryDto } from "@tenant-management/shared/types/lily-role.types";

type LilyListEnvelope<T> = {
  success: boolean;
  code: number;
  message: string;
  data: T;
  meta?: TnntPageMeta;
};

export const lilyRoleService = {
  /** `POST /roles/pageable` — roles for current org (`x-organization-id`). */
  listPage: async (
    organizationId?: number,
  ): Promise<LilyRoleSummaryDto[]> => {
    const res = await lilyClient.post<LilyListEnvelope<LilyRoleSummaryDto[]>>(
      "/roles/pageable",
      {
        pageNumber: 1,
        pageSize: 500,
        sortBy: "name",
        sortOrder: "ASC",
        filter: organizationId != null ? { organizationId } : {},
      },
      organizationId != null
        ? { headers: { [X_ORGANIZATION_ID_HEADER]: String(organizationId) } }
        : undefined,
    );
    return Array.isArray(res.data.data) ? res.data.data : [];
  },
};
