import {
  readOrganizationIdFromCookie,
  readSessionFromCookies,
  X_ORGANIZATION_ID_HEADER,
} from "@repo/auth-shared";
import { isAxiosError } from "axios";
import { lilyMainClient } from "@/shared/api/lily-main-client";
import { getSessionUserNumericId } from "@/shared/auth/session-user-id";
import type { PageMetaDto } from "@/shared/types/rbac-module.types";
import {
  lilyProfileESignUrl,
  type LilyUserDto,
  type LilyUserProfileDto,
  type LilyUserProfileUpdateRequest,
  type LilyUserUpdateRequest,
  type LilyUserPageRequest,
} from "@/shared/types/lily-user.types";

type ApiEnvelope<T, M = unknown> = {
  success: boolean;
  message?: string;
  data: T;
  meta?: M;
};

function axiosErrorMessage(e: unknown): string {
  if (isAxiosError(e)) {
    const data = e.response?.data as { message?: string } | undefined;
    return data?.message?.trim() || e.message || "Request failed";
  }
  if (e instanceof Error) return e.message;
  return "Unknown error";
}

function orgHeaders(): Record<string, string> | undefined {
  const raw = readOrganizationIdFromCookie();
  const n = raw ? Number(raw) : NaN;
  if (!Number.isFinite(n) || n < 1) return undefined;
  return { [X_ORGANIZATION_ID_HEADER]: String(n) };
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

/** `GET /api/v1/users/auth/{authServerUserId}` */
export async function getLilyUserByAuthServerUserId(
  authServerUserId: string,
): Promise<LilyUserDto> {
  const id = authServerUserId.trim();
  if (!id) {
    throw new Error("Auth user id is required");
  }
  try {
    const res = await lilyMainClient.get<ApiEnvelope<LilyUserDto>>(
      `/users/auth/${encodeURIComponent(id)}`,
    );
    if (!res.data.success || res.data.data == null) {
      throw new Error(res.data.message ?? "Request failed");
    }
    return res.data.data;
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

/** `PUT /api/v1/users/{id}` */
export async function putLilyUser(
  id: number,
  body: LilyUserUpdateRequest,
): Promise<LilyUserDto> {
  try {
    const res = await lilyMainClient.put<ApiEnvelope<LilyUserDto>>(
      `/users/${id}`,
      body,
      { headers: orgHeaders() },
    );
    if (!res.data.success || res.data.data == null) {
      throw new Error(res.data.message ?? "Request failed");
    }
    return res.data.data;
  } catch (e) {
    throw new Error(axiosErrorMessage(e));
  }
}

/** `PUT /api/v1/user-profiles/by-user/{userId}` */
export async function putLilyUserProfileByUserId(
  userId: number,
  body: LilyUserProfileUpdateRequest,
): Promise<LilyUserProfileDto> {
  try {
    const res = await lilyMainClient.put<ApiEnvelope<LilyUserProfileDto>>(
      `/user-profiles/by-user/${userId}`,
      body,
      { headers: orgHeaders() },
    );
    if (!res.data.success || res.data.data == null) {
      throw new Error(res.data.message ?? "Request failed");
    }
    return res.data.data;
  } catch (e) {
    throw new Error(axiosErrorMessage(e));
  }
}

/** `PUT /api/v1/me/e-sign-image` — persist file-service URL on current user's profile. */
export async function putLilyMyESignImage(
  eSignImageUrl: string,
): Promise<LilyUserProfileDto | null> {
  try {
    const res = await lilyMainClient.put<ApiEnvelope<LilyUserProfileDto>>(
      "/me/e-sign-image",
      { eSignImageUrl },
    );
    if (!res.data.success) {
      return null;
    }
    return res.data.data ?? null;
  } catch {
    return null;
  }
}

/** Profile e-sign of the signed-in staff user (for invoice Accountant / Approved by Sign). */
export async function fetchCurrentUserESignImageUrl(): Promise<string> {
  let userId = getSessionUserNumericId();
  if (userId == null) {
    const authId = readSessionFromCookies()?.user?.id?.trim();
    if (!authId) {
      throw new Error("Not signed in");
    }
    const user = await getLilyUserByAuthServerUserId(authId);
    userId = user.id;
  }
  const profile = await getLilyUserProfileByUserId(userId);
  const url = lilyProfileESignUrl(profile);
  if (!url) {
    throw new Error("Upload an e-sign on My profile first.");
  }
  return url;
}
