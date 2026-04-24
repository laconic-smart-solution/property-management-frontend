import type { OrganizationDto } from "@/shared/types/organization.types";
import { organizationDirectoryClient } from "@/shared/api/organization-directory-client";

type ApiEnvelope<T> = {
  success: boolean;
  message?: string;
  data: T;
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

export const organizationService = {
  listAll: async (): Promise<OrganizationDto[]> => {
    const res = await organizationDirectoryClient.get<
      ApiEnvelope<OrganizationDto[]>
    >("/organizations");
    const data = unwrapData(res);
    return Array.isArray(data) ? data : [];
  },

  getById: async (id: number): Promise<OrganizationDto> => {
    const res = await organizationDirectoryClient.get<
      ApiEnvelope<OrganizationDto>
    >(`/organizations/${id}`);
    return unwrapData(res);
  },

  create: async (body: { name: string; code?: string }): Promise<OrganizationDto> => {
    const res = await organizationDirectoryClient.post<
      ApiEnvelope<OrganizationDto>
    >("/organizations", body);
    return unwrapData(res);
  },

  update: async (
    id: number,
    body: { name: string; code?: string },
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
