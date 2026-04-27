import { tnntClient } from "@tenant-management/shared/api/tnnt-client";
import { toTnntPageResult } from "@tenant-management/shared/lib/tnnt-page.utils";
import { lilyUserService } from "@tenant-management/shared/services/lily-user.service";
import type { LilyUserDto } from "@tenant-management/shared/types/lily-user.types";
import type {
  TnntApiEnvelope,
  TnntCustomerCreateRequest,
  TnntCustomerDto,
  TnntCustomerPageRequest,
  TnntCustomerUpdateRequest,
  TnntPageResult,
} from "@tenant-management/shared/types/tnnt-api.types";

function toTenantCustomerDto(user: LilyUserDto): TnntCustomerDto {
  const first = user.firstName?.trim() ?? "";
  const last = user.lastName?.trim() ?? "";
  const fullName = [first, last].filter(Boolean).join(" ").trim();

  return {
    id: user.id,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
    userId: user.id,
    userAccountId: user.id,
    userEmail: user.email,
    userFirstName: user.firstName,
    userLastName: user.lastName,
    companyName: fullName || user.username || user.email || `User #${user.id}`,
    customerType: "INDIVIDUAL",
    status: "ACTIVE",
    preferredLanguage: "EN",
  };
}

export const tnntCustomerService = {
  page: async (body: TnntCustomerPageRequest): Promise<TnntPageResult<TnntCustomerDto>> => {
    const keyword = body.filter?.companyName?.trim();
    const userPage = await lilyUserService.page({
      pageNumber: body.pageNumber,
      pageSize: body.pageSize,
      sortBy: body.sortBy ?? "username",
      sortOrder: body.sortOrder,
      filter: keyword
        ? keyword.includes("@")
          ? { email: keyword }
          : { firstName: keyword }
        : undefined,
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
