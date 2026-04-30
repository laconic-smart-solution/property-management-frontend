import { X_ORGANIZATION_ID_HEADER } from "@repo/auth-shared";
import { lilyMainClient } from "@/shared/api/lily-main-client";
import type { PageMetaDto } from "@/shared/types/rbac-module.types";
import type { LilyUserDto, LilyUserPageRequest } from "@/shared/types/lily-user.types";

type ApiEnvelope<T, M = unknown> = {
  success: boolean;
  message?: string;
  data: T;
  meta?: M;
};

function orgHeaders(organizationId: number): Record<string, string> {
  return { [X_ORGANIZATION_ID_HEADER]: String(organizationId) };
}

export const organizationUserService = {
  /** `POST /users/pageable` scoped to one org (header + filter). */
  pageForOrganization: async (
    organizationId: number,
    body: Omit<LilyUserPageRequest, "filter"> & {
      filter?: Omit<NonNullable<LilyUserPageRequest["filter"]>, "organizationId">;
    },
  ): Promise<{ items: LilyUserDto[]; meta?: PageMetaDto }> => {
    const res = await lilyMainClient.post<
      ApiEnvelope<LilyUserDto[], PageMetaDto>
    >(
      "/users/pageable",
      {
        pageNumber: body.pageNumber ?? 1,
        pageSize: body.pageSize ?? 20,
        sortBy: body.sortBy ?? "username",
        sortOrder: body.sortOrder ?? "ASC",
        filter: {
          organizationId,
          ...body.filter,
        },
      },
      { headers: orgHeaders(organizationId) },
    );
    if (res.data.success === false) {
      throw new Error(res.data.message ?? "Request failed");
    }
    const items = Array.isArray(res.data.data) ? res.data.data : [];
    return { items, meta: res.data.meta };
  },
};
