import { tnntClient } from "@tenant-management/shared/api/tnnt-client";
import {
  customerTypeFromLilyUser,
  displayNameFromLilyUser,
  isCompanyLilyUser,
} from "@tenant-management/shared/lib/lily-user-company";
import { toTnntPageResult } from "@tenant-management/shared/lib/tnnt-page.utils";
import { lilyUserService } from "@tenant-management/shared/services/lily-user.service";
import type { LilyUserDto, LilyUserFilter } from "@tenant-management/shared/types/lily-user.types";
import type {
  TnntApiEnvelope,
  TnntCustomerCreateRequest,
  TnntCustomerDto,
  TnntCustomerPageRequest,
  TnntCustomerUpdateRequest,
  TnntPageResult,
} from "@tenant-management/shared/types/tnnt-api.types";

function toTenantCustomerDto(user: LilyUserDto): TnntCustomerDto {
  const isCorporate = isCompanyLilyUser(user);
  const displayName = displayNameFromLilyUser(user);

  return {
    id: user.id,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
    userId: user.id,
    userAccountId: user.id,
    userEmail: user.email,
    userFirstName: user.firstName,
    userLastName: isCorporate ? undefined : user.lastName,
    username: user.username,
    roleId: user.roleId,
    roleName: user.roleName,
    companyName: displayName,
    customerType: customerTypeFromLilyUser(user),
    status: "ACTIVE",
    preferredLanguage: "EN",
  };
}

function lilyFilterFromKeyword(keyword: string): LilyUserFilter | undefined {
  const k = keyword.trim();
  if (!k) return undefined;
  if (k.includes("@")) return { email: k };
  const parts = k.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return { firstName: parts[0], lastName: parts.slice(1).join(" ") };
  }
  return { firstName: k };
}

export const tnntCustomerService = {
  page: async (body: TnntCustomerPageRequest): Promise<TnntPageResult<TnntCustomerDto>> => {
    const keyword = body.filter?.companyName?.trim();
    const userPage = await lilyUserService.page({
      pageNumber: body.pageNumber,
      pageSize: body.pageSize,
      sortBy: body.sortBy ?? "username",
      sortOrder: body.sortOrder,
      filter: lilyFilterFromKeyword(keyword ?? ""),
    });
    return toTnntPageResult(
      userPage.data.map(toTenantCustomerDto),
      userPage.meta,
      { pageNumber: body.pageNumber, pageSize: body.pageSize },
    );
  },

  getById: async (id: number): Promise<TnntCustomerDto> => {
    const user = await lilyUserService.getById(id);
    return toTenantCustomerDto(user);
  },

  create: async (body: TnntCustomerCreateRequest): Promise<TnntCustomerDto> => {
    const res = await tnntClient.post<TnntApiEnvelope<TnntCustomerDto>>("/customers", body);
    return res.data.data;
  },

  update: async (id: number, body: TnntCustomerUpdateRequest): Promise<TnntCustomerDto> => {
    const res = await tnntClient.put<TnntApiEnvelope<TnntCustomerDto>>(`/customers/${id}`, body);
    return res.data.data;
  },

  delete: async (id: number): Promise<void> => {
    await tnntClient.delete(`/customers/${id}`);
  },
};
