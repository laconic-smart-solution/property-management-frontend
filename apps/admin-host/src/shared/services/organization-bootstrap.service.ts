import { X_ORGANIZATION_ID_HEADER } from "@repo/auth-shared";
import { lilyMainClient } from "@/shared/api/lily-main-client";
import type { RoleSummaryDto } from "@/shared/types/lily-role.types";
import type { LilyUserCreateRequest, LilyUserDto } from "@/shared/types/lily-user.types";

type ApiEnvelope<T> = {
  success: boolean;
  message?: string;
  data: T;
};

function orgHeaders(organizationId: number): Record<string, string> {
  return { [X_ORGANIZATION_ID_HEADER]: String(organizationId) };
}

function unwrapData<T>(res: { data: ApiEnvelope<T> }): T {
  if (res.data.success === false) {
    throw new Error(res.data.message ?? "Request failed");
  }
  return res.data.data;
}

export const organizationBootstrapService = {
  listRolesForOrganization: async (
    organizationId: number,
  ): Promise<RoleSummaryDto[]> => {
    const res = await lilyMainClient.post<ApiEnvelope<RoleSummaryDto[]>>(
      "/roles/pageable",
      {
        pageNumber: 1,
        pageSize: 500,
        sortBy: "name",
        sortOrder: "ASC",
        filter: { organizationId },
      },
      { headers: orgHeaders(organizationId) },
    );
    const data = unwrapData(res);
    return Array.isArray(data) ? data : [];
  },

  createUser: async (
    organizationId: number,
    body: LilyUserCreateRequest,
  ): Promise<LilyUserDto> => {
    const res = await lilyMainClient.post<ApiEnvelope<LilyUserDto>>(
      "/users",
      { ...body, organizationId },
      { headers: orgHeaders(organizationId) },
    );
    return unwrapData(res);
  },

  createUserProfilePhone: async (
    organizationId: number,
    userId: number,
    phoneNumber: string,
  ): Promise<void> => {
    const res = await lilyMainClient.post<ApiEnvelope<unknown>>(
      "/user-profiles",
      { userId, phoneNumber },
      { headers: orgHeaders(organizationId) },
    );
    if (res.data.success === false) {
      throw new Error(res.data.message ?? "Request failed");
    }
  },
};
