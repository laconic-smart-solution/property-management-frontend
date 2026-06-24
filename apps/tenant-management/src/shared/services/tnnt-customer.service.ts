import {
  customerTypeFromLilyUser,
  displayNameFromLilyUser,
  isCompanyLilyUser,
} from "@tenant-management/shared/lib/lily-user-company";
import { toTnntPageResult } from "@tenant-management/shared/lib/tnnt-page.utils";
import { lilyUserProfileService } from "@tenant-management/shared/services/lily-user-profile.service";
import { lilyUserService } from "@tenant-management/shared/services/lily-user.service";
import { COMPANY_USER_LAST_NAME } from "@tenant-management/features/users/create-org-user-form.schema";
import type {
  LilyUserDto,
  LilyUserFilter,
  LilyUserProfileDto,
  LilyUserProfileUpdateRequest,
} from "@tenant-management/shared/types/lily-user.types";
import type {
  TnntCustomerCreateRequest,
  TnntCustomerDto,
  TnntCustomerPageRequest,
  TnntCustomerUpdateRequest,
  TnntPageResult,
} from "@tenant-management/shared/types/tnnt-api.types";

function toTenantCustomerDto(
  user: LilyUserDto,
  profile?: LilyUserProfileDto | null,
): TnntCustomerDto {
  const isCorporate = isCompanyLilyUser(user);
  const displayName = displayNameFromLilyUser(user);
  const companyName = isCorporate
    ? profile?.tenantCompanyName?.trim() || displayName
    : displayName;

  return {
    id: user.id,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt ?? profile?.updatedAt,
    userId: user.id,
    userAccountId: user.id,
    userEmail: user.email,
    userFirstName: user.firstName,
    userLastName: isCorporate ? undefined : user.lastName,
    username: user.username,
    roleId: user.roleId,
    roleName: user.roleName,
    companyName,
    customerType: customerTypeFromLilyUser(user),
    nationality: profile?.nationality ?? undefined,
    phone: profile?.phoneNumber?.trim() || profile?.tenantCompanyContactPhNo?.trim() || undefined,
    address: profile?.address ?? undefined,
    taxId: profile?.tenantTaxId ?? undefined,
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

function splitIndividualName(fullName: string): { firstName: string; lastName: string } {
  const trimmed = fullName.trim();
  const spaceIdx = trimmed.indexOf(" ");
  if (spaceIdx === -1) {
    return { firstName: trimmed, lastName: "" };
  }
  return {
    firstName: trimmed.slice(0, spaceIdx).trim(),
    lastName: trimmed.slice(spaceIdx + 1).trim(),
  };
}

function buildProfileUpdateBody(body: TnntCustomerUpdateRequest): LilyUserProfileUpdateRequest {
  const profileBody: LilyUserProfileUpdateRequest = {};

  if (body.phone?.trim()) {
    profileBody.phoneNumber = body.phone.trim();
  }
  if (body.nationality != null) {
    profileBody.nationality = body.nationality;
  }
  if (body.address != null) {
    profileBody.address = body.address;
  }
  if (body.taxId != null) {
    profileBody.tenantTaxId = body.taxId;
  }
  if (body.customerType === "CORPORATE" && body.companyName?.trim()) {
    profileBody.tenantCompanyName = body.companyName.trim();
    profileBody.tenantCompanyContactPhNo = body.phone?.trim() || undefined;
  }

  return profileBody;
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
      userPage.data.map((user) => toTenantCustomerDto(user)),
      userPage.meta,
      { pageNumber: body.pageNumber, pageSize: body.pageSize },
    );
  },

  getById: async (id: number): Promise<TnntCustomerDto> => {
    const [user, profile] = await Promise.all([
      lilyUserService.getById(id),
      lilyUserProfileService.getByUserId(id).catch(() => null),
    ]);
    return toTenantCustomerDto(user, profile);
  },

  create: async (body: TnntCustomerCreateRequest): Promise<TnntCustomerDto> => {
    throw new Error(
      "Creating tenants via /tnnt/customers is no longer supported. Use Users → Create user instead.",
    );
  },

  update: async (id: number, body: TnntCustomerUpdateRequest): Promise<TnntCustomerDto> => {
    const user = await lilyUserService.getById(id);
    const roleId = user.roleId;
    const email = user.email?.trim();
    if (roleId == null || roleId < 1 || !email) {
      throw new Error("User is missing role or email required for update.");
    }

    const profileBody = buildProfileUpdateBody(body);
    if (Object.keys(profileBody).length > 0) {
      await lilyUserProfileService.updateByUserId(id, profileBody);
    }

    const companyName = body.companyName?.trim();
    if (companyName) {
      const names =
        body.customerType === "CORPORATE"
          ? { firstName: companyName, lastName: COMPANY_USER_LAST_NAME }
          : splitIndividualName(companyName);

      await lilyUserService.update(id, {
        roleId,
        organizationId: user.organizationId,
        email,
        username: user.username,
        firstName: names.firstName,
        lastName: names.lastName || user.lastName,
        authServerUserId: user.authServerUserId,
        profilePhotoUrl: user.profilePhotoUrl,
      });
    }

    return tnntCustomerService.getById(id);
  },

  delete: async (id: number): Promise<void> => {
    await lilyUserService.delete(id);
  },
};
