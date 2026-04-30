import { lilyClient } from "@tenant-management/shared/api/lily-client";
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
  listPage: async (): Promise<LilyRoleSummaryDto[]> => {
    const res = await lilyClient.post<LilyListEnvelope<LilyRoleSummaryDto[]>>(
      "/roles/pageable",
      {
        pageNumber: 1,
        pageSize: 500,
        sortBy: "name",
        sortOrder: "ASC",
        filter: {},
      },
    );
    return Array.isArray(res.data.data) ? res.data.data : [];
  },
};
