import { X_ORGANIZATION_ID_HEADER } from "@repo/auth-shared";
import { AxiosError, isAxiosError } from "axios";
import { lilyMainClient } from "@/shared/api/lily-main-client";
import type { PageMetaDto } from "@/shared/types/rbac-module.types";
import type {
  LilyUserDto,
  LilyUserProfileDto,
  LilyUserPageRequest,
} from "@/shared/types/lily-user.types";

type ApiEnvelope<T, M = unknown> = {
  success: boolean;
  message?: string;
  data: T;
  meta?: M;
};

function axiosErrorMessage(e: unknown): string {
  if (e instanceof AxiosError) {
    return e.message || "Request failed";
  }
  if (e instanceof Error) return e.message;
  return "Unknown error";
}

export type LilyUsersPageableOptions = {
  /** When set, scopes search to the active organization (header + filter). */
  organizationId?: number | null;
};

/** `POST /api/v1/users/pageable` — paginated Lily users for combobox search. */
export async function postLilyUsersPageable(
  body: LilyUserPageRequest,
  options?: LilyUsersPageableOptions,
): Promise<{ items: LilyUserDto[]; meta: PageMetaDto | null }> {
  const orgId =
    options?.organizationId != null && options.organizationId > 0
      ? options.organizationId
      : null;
  try {
    const res = await lilyMainClient.post<ApiEnvelope<LilyUserDto[], PageMetaDto>>(
      "/users/pageable",
      {
        pageNumber: body.pageNumber ?? 1,
        pageSize: body.pageSize ?? 20,
        sortBy: body.sortBy ?? "username",
        sortOrder: body.sortOrder ?? "ASC",
        filter: {
          ...body.filter,
          ...(orgId != null ? { organizationId: orgId } : {}),
        },
      },
      orgId != null
        ? { headers: { [X_ORGANIZATION_ID_HEADER]: String(orgId) } }
        : undefined,
    );
    if (!res.data.success || res.data.data == null) {
      throw new Error(res.data.message ?? "Request failed");
    }
    return { items: res.data.data, meta: res.data.meta ?? null };
  } catch (e) {
    throw new Error(axiosErrorMessage(e));
  }
}

/** `GET /api/v1/users/{id}` */
export async function getLilyUserById(id: number): Promise<LilyUserDto> {
  try {
    const res = await lilyMainClient.get<ApiEnvelope<LilyUserDto>>(`/users/${id}`);
    if (!res.data.success || res.data.data == null) {
      throw new Error(res.data.message ?? "Request failed");
    }
    return res.data.data;
  } catch (e) {
    throw new Error(axiosErrorMessage(e));
  }
}

/** `GET /api/v1/user-profiles/by-user/{userId}` */
export async function getLilyUserProfileByUserId(
  userId: number,
): Promise<LilyUserProfileDto | null> {
  try {
    const res = await lilyMainClient.get<ApiEnvelope<LilyUserProfileDto>>(
      `/user-profiles/by-user/${userId}`,
    );
    if (!res.data.success || res.data.data == null) {
      return null;
    }
    return res.data.data;
  } catch {
    return null;
  }
}
