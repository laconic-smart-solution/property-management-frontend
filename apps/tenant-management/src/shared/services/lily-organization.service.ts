import { lilyClient } from "@tenant-management/shared/api/lily-client";
import type { LilyOrganizationDto } from "@tenant-management/shared/types/lily-organization.types";

type LilyApiEnvelope<T> = {
  success: boolean;
  code: number;
  message: string;
  data: T;
  meta?: {
    page?: number;
    size?: number;
    totalElements?: number;
    totalPages?: number;
  };
};

export const lilyOrganizationService = {
  listAll: async (): Promise<LilyOrganizationDto[]> => {
    const out: LilyOrganizationDto[] = [];
    let pageNumber = 1;
    let totalPages = 1;

    do {
      const res = await lilyClient.post<LilyApiEnvelope<LilyOrganizationDto[]>>(
        "/organizations/pageable",
        {
          pageNumber,
          pageSize: 200,
          sortBy: "name",
          sortOrder: "ASC",
          filter: {},
        },
      );
      const rows = Array.isArray(res.data.data) ? res.data.data : [];
      out.push(...rows);
      totalPages = Math.max(1, res.data.meta?.totalPages ?? 1);
      pageNumber += 1;
    } while (pageNumber <= totalPages);

    return out;
  },
};
