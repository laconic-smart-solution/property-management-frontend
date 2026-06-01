import { lilyRbacClient } from "@role-and-permission/shared/api/lily-rbac-client";
import type {
  LilyApiResponse,
  PageMeta,
  RbacModuleDto,
  RbacPermissionDto,
  RoleDetailDto,
  RolePageRequest,
  RoleSummaryDto,
} from "@role-and-permission/shared/types/rp-api.types";

export async function postRolesPageable(
  body: RolePageRequest,
): Promise<{ data: RoleSummaryDto[]; meta: PageMeta | null }> {
  const res = await lilyRbacClient.post<LilyApiResponse<RoleSummaryDto[]>>(
    "/roles/pageable",
    body,
  );
  const payload = res.data;
  if (!payload.success) {
    throw new Error(payload.message || "Failed to load roles");
  }
  return { data: payload.data ?? [], meta: (payload.meta as PageMeta) ?? null };
}

export async function createRole(body: {
  organizationId: number | null;
  name: string;
  systemRole: boolean;
  permissionIds?: number[];
}): Promise<RoleSummaryDto> {
  const res = await lilyRbacClient.post<LilyApiResponse<RoleSummaryDto>>(
    "/roles",
    {
      organizationId: body.organizationId ?? null,
      name: body.name,
      systemRole: body.systemRole,
      permissionIds: body.permissionIds ?? [],
    },
  );
  const payload = res.data;
  if (!payload.success || !payload.data) {
    throw new Error(payload.message || "Failed to create role");
  }
  return payload.data;
}

export async function getRoleDetail(
  roleId: number,
  modulesPageNumber = 1,
  modulesPageSize = 50,
): Promise<RoleDetailDto> {
  const res = await lilyRbacClient.get<LilyApiResponse<RoleDetailDto>>(
    `/roles/${roleId}`,
    {
      params: { modulesPageNumber, modulesPageSize },
    },
  );
  const payload = res.data;
  if (!payload.success || !payload.data) {
    throw new Error(payload.message || "Failed to load role");
  }
  return payload.data;
}

export async function postPermissionsPageable(body: {
  pageNumber?: number;
  pageSize?: number;
  sortBy?: string;
  sortOrder?: "ASC" | "DESC";
  /** When set, each row includes assignedToRole for this role (not a filter field). */
  roleId?: number;
  filter?: { name?: string; moduleId?: number };
}): Promise<{ data: RbacPermissionDto[]; meta: PageMeta | null }> {
  const res = await lilyRbacClient.post<LilyApiResponse<RbacPermissionDto[]>>(
    "/permissions/pageable",
    {
      pageNumber: body.pageNumber ?? 1,
      pageSize: body.pageSize ?? 200,
      sortBy: body.sortBy ?? "name",
      sortOrder: body.sortOrder ?? "ASC",
      ...(body.roleId != null ? { roleId: body.roleId } : {}),
      filter: body.filter ?? {},
    },
  );
  const payload = res.data;
  if (!payload.success) {
    throw new Error(payload.message || "Failed to load permissions");
  }
  return { data: payload.data ?? [], meta: (payload.meta as PageMeta) ?? null };
}

export async function postModulesPageable(body: {
  pageNumber?: number;
  pageSize?: number;
  filter?: { name?: string; organizationId?: number };
}): Promise<{ data: RbacModuleDto[]; meta: PageMeta | null }> {
  const res = await lilyRbacClient.post<LilyApiResponse<RbacModuleDto[]>>(
    "/module/pageable",
    {
      pageNumber: body.pageNumber ?? 1,
      pageSize: body.pageSize ?? 200,
      sortBy: "name",
      sortOrder: "ASC",
      filter: body.filter ?? {},
    },
  );
  const payload = res.data;
  if (!payload.success) {
    throw new Error(payload.message || "Failed to load modules");
  }
  return { data: payload.data ?? [], meta: (payload.meta as PageMeta) ?? null };
}

export async function putRolePermissions(
  roleId: number,
  permissionIds: number[],
): Promise<void> {
  const res = await lilyRbacClient.put<LilyApiResponse<unknown>>(
    `/roles/${roleId}/permissions`,
    { permissionIds },
  );
  const payload = res.data;
  if (!payload.success) {
    throw new Error(payload.message || "Failed to save permissions");
  }
}
