import { lilyClient } from "@tenant-management/shared/api/lily-client";
import { toTnntPageResult } from "@tenant-management/shared/lib/tnnt-page.utils";
import type { TnntPageMeta, TnntPageResult } from "@tenant-management/shared/types/tnnt-api.types";
import type {
  LilyAddUserToOrganizationRequest,
  LilyUserCreateRequest,
  LilyUserDto,
  LilyUserPageRequest,
  LilyUserChangeCredentialsRequest,
  LilyUserProfileDto,
  LilyUserProfileUpdateRequest,
  LilyUserRoleAssignmentDto,
  LilyUserUpdateRequest,
  LilyUserUpdateRoleRequest,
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

  listAll: async (): Promise<LilyUserDto[]> => {
    const res = await lilyClient.get<LilyApiEnvelope<LilyUserDto[]>>("/users");
    const rows = res.data.data;
    return Array.isArray(rows) ? rows : [];
  },

  create: async (body: LilyUserCreateRequest): Promise<LilyUserDto> => {
    const res = await lilyClient.post<LilyApiEnvelope<LilyUserDto>>("/users", body);
    return res.data.data;
  },

  addUserToOrganization: async (
    body: LilyAddUserToOrganizationRequest,
  ): Promise<LilyUserRoleAssignmentDto> => {
    const res = await lilyClient.post<LilyApiEnvelope<LilyUserRoleAssignmentDto>>(
      "/users/organization-roles",
      body,
    );
    return res.data.data;
  },

  verifyOtp: async (id: number): Promise<void> => {
    await lilyClient.post<LilyApiEnvelope<null>>(`/users/${id}/verify-otp`);
  },

  updateRole: async (id: number, body: LilyUserUpdateRoleRequest): Promise<LilyUserDto> => {
    const res = await lilyClient.patch<LilyApiEnvelope<LilyUserDto>>(`/users/${id}/role`, body);
    return res.data.data;
  },

  update: async (id: number, body: LilyUserUpdateRequest): Promise<LilyUserDto> => {
    const res = await lilyClient.put<LilyApiEnvelope<LilyUserDto>>(`/users/${id}`, body);
    return res.data.data;
  },

  changeCredentials: async (
    id: number,
    body: LilyUserChangeCredentialsRequest,
  ): Promise<LilyUserDto> => {
    const res = await lilyClient.put<LilyApiEnvelope<LilyUserDto>>(`/users/${id}/credentials`, body);
    return res.data.data;
  },

  delete: async (id: number): Promise<void> => {
    await lilyClient.delete<LilyApiEnvelope<unknown>>(`/users/${id}`);
  },
};

