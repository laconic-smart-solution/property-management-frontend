import type { PageMetaDto } from "@/shared/types/rbac-module.types";
import type {
  OrganizationCreateRequest,
  OrganizationDto,
  OrganizationPageRequest,
  OrganizationUpdateRequest,
} from "@/shared/types/organization.types";
import { organizationDirectoryClient } from "@/shared/api/organization-directory-client";

type ApiEnvelope<T, M = unknown> = {
  success: boolean;
  message?: string;
  data: T;
  meta?: M;
};

function unwrapData<T>(res: { data: ApiEnvelope<T> }): T {
  const { data } = res.data;
  if (res.data.success === false) {
    throw new Error(res.data.message ?? "Request failed");
  }
  return data;
}

function assertOk(res: { data: ApiEnvelope<unknown> }): void {
  if (res.data.success === false) {
    throw new Error(res.data.message ?? "Request failed");
  }
}

/**
 * Organization directory on Lily `GET|POST|PUT|DELETE /api/v1/organizations` (+ pageable, by code).
 */
export const organizationService = {
  /** `GET /organizations` — full list (no pagination). */
  listAll: async (): Promise<OrganizationDto[]> => {
    const res = await organizationDirectoryClient.get<
      ApiEnvelope<OrganizationDto[]>
    >("/organizations");
    const data = unwrapData(res);
    return Array.isArray(data) ? data : [];
  },

  /** `POST /organizations/pageable` — paginated directory. */
  page: async (
    body: OrganizationPageRequest,
  ): Promise<{ items: OrganizationDto[]; meta?: PageMetaDto }> => {
    const res = await organizationDirectoryClient.post<
      ApiEnvelope<OrganizationDto[], PageMetaDto>
    >("/organizations/pageable", {
      pageNumber: body.pageNumber ?? 1,
      pageSize: body.pageSize ?? 20,
      sortBy: body.sortBy ?? "name",
      sortOrder: body.sortOrder ?? "ASC",
      filter: body.filter ?? {},
    });
    if (res.data.success === false) {
      throw new Error(res.data.message ?? "Request failed");
    }
    const items = Array.isArray(res.data.data) ? res.data.data : [];
    return { items, meta: res.data.meta };
  },

  getById: async (id: number): Promise<OrganizationDto> => {
    const res = await organizationDirectoryClient.get<
      ApiEnvelope<OrganizationDto>
    >(`/organizations/${id}`);
    return unwrapData(res);
  },

  /** `GET /organizations/code/{code}` */
  getByCode: async (code: string): Promise<OrganizationDto> => {
    const encoded = encodeURIComponent(code.trim());
    const res = await organizationDirectoryClient.get<
      ApiEnvelope<OrganizationDto>
    >(`/organizations/code/${encoded}`);
    return unwrapData(res);
  },

  create: async (body: OrganizationCreateRequest): Promise<OrganizationDto> => {
    const res = await organizationDirectoryClient.post<
      ApiEnvelope<OrganizationDto>
    >("/organizations", body);
    return unwrapData(res);
  },

  update: async (
    id: number,
    body: OrganizationUpdateRequest,
  ): Promise<OrganizationDto> => {
    const res = await organizationDirectoryClient.put<
      ApiEnvelope<OrganizationDto>
    >(`/organizations/${id}`, body);
    return unwrapData(res);
  },

  remove: async (id: number): Promise<void> => {
    const res = await organizationDirectoryClient.delete<ApiEnvelope<unknown>>(
      `/organizations/${id}`,
    );
    assertOk(res);
  },
};
