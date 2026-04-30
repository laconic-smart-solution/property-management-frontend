import { lilyClient } from "@tenant-management/shared/api/lily-client";
import { toTnntPageResult } from "@tenant-management/shared/lib/tnnt-page.utils";
import type { TnntPageMeta, TnntPageResult } from "@tenant-management/shared/types/tnnt-api.types";
import type {
  LilyUserCreateRequest,
  LilyUserDto,
  LilyUserPageRequest,
} from "@tenant-management/shared/types/lily-user.types";

type LilyApiEnvelope<T> = {
  success: boolean;
  code: number;
  message: string;
  data: T;
  meta?: TnntPageMeta;
};

export const lilyUserService = {
  page: async (body: LilyUserPageRequest): Promise<TnntPageResult<LilyUserDto>> => {
    const res = await lilyClient.post<LilyApiEnvelope<LilyUserDto[]>>("/users/pageable", {
      pageNumber: body.pageNumber ?? 1,
      pageSize: body.pageSize ?? 20,
      sortBy: body.sortBy ?? "username",
      sortOrder: body.sortOrder ?? "ASC",
      filter: body.filter ?? {},
    });
    const rows = Array.isArray(res.data.data) ? res.data.data : [];
    return toTnntPageResult(rows, res.data.meta, {
      pageNumber: body.pageNumber ?? 1,
      pageSize: body.pageSize ?? 20,
    });
  },

  getById: async (id: number): Promise<LilyUserDto> => {
    const res = await lilyClient.get<LilyApiEnvelope<LilyUserDto>>(`/users/${id}`);
    return res.data.data;
  },

  create: async (body: LilyUserCreateRequest): Promise<LilyUserDto> => {
    const res = await lilyClient.post<LilyApiEnvelope<LilyUserDto>>("/users", body);
    return res.data.data;
  },
};

