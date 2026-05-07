import { AxiosError } from "axios";
import { lilyApiClient } from "@contract-agreement/shared/api/lily-http-client";
import type { LilySvoApiResponse, LilySvoPageMeta } from "@contract-agreement/shared/types/lily-api.types";
import type { LilyUserDto, LilyUserPageRequest } from "@contract-agreement/shared/types/lily-user.types";

function axiosErrorMessage(e: unknown): string {
  if (e instanceof AxiosError) {
    return e.message || "Request failed";
  }
  if (e instanceof Error) return e.message;
  return "Unknown error";
}

/** `POST /api/v1/users/pageable` — paginated Lily users for combobox search. */
export async function postLilyUsersPageable(
  body: LilyUserPageRequest,
): Promise<{ items: LilyUserDto[]; meta: LilySvoPageMeta | null }> {
  try {
    const res = await lilyApiClient.post<LilySvoApiResponse<LilyUserDto[]>>("/users/pageable", {
      pageNumber: body.pageNumber ?? 1,
      pageSize: body.pageSize ?? 20,
      sortBy: body.sortBy ?? "username",
      sortOrder: body.sortOrder ?? "ASC",
      filter: body.filter ?? {},
    });
    const envelope = res.data;
    if (!envelope.success || envelope.data == null) {
      throw new Error(envelope.message ?? "Request failed");
    }
    return { items: envelope.data, meta: envelope.meta ?? null };
  } catch (e) {
    throw new Error(axiosErrorMessage(e));
  }
}

/** `GET /api/v1/users/{id}` */
export async function getLilyUserById(id: number): Promise<LilyUserDto> {
  try {
    const res = await lilyApiClient.get<LilySvoApiResponse<LilyUserDto>>(`/users/${id}`);
    const envelope = res.data;
    if (!envelope.success || envelope.data == null) {
      throw new Error(envelope.message ?? "Request failed");
    }
    return envelope.data;
  } catch (e) {
    throw new Error(axiosErrorMessage(e));
  }
}
