import { AxiosError } from "axios";
import { lilyMainClient } from "./lily-main-client";
import type {
  LilyApiEnvelope,
  LilyPageMeta,
  LilyUserDto,
  LilyUserPageRequest,
} from "../types/lily-user.types";

function axiosErrorMessage(e: unknown): string {
  if (e instanceof AxiosError) {
    return e.message || "Request failed";
  }
  if (e instanceof Error) return e.message;
  return "Unknown error";
}

/** `POST /api/v1/users/pageable` — org-scoped user search for booking customer picker. */
export async function postLilyUsersPageable(
  body: LilyUserPageRequest,
): Promise<{ items: LilyUserDto[]; meta: LilyPageMeta | null }> {
  try {
    const res = await lilyMainClient.post<LilyApiEnvelope<LilyUserDto[]>>("/users/pageable", {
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
