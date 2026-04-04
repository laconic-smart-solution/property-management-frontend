import { prtyClient } from "@property-management/shared/api/prty-client";
import type {
  ApiEnvelope,
  PrtyFacilityCreateRequest,
  PrtyFacilityDto,
  PrtyFacilityUpdateRequest,
} from "@property-management/shared/types/prty-api.types";

export const prtyFacilityService = {
  getAll: async (): Promise<PrtyFacilityDto[]> => {
    const res = await prtyClient.get<ApiEnvelope<PrtyFacilityDto[]>>("/facilities");
    const data = res.data.data;
    return Array.isArray(data) ? data : [];
  },

  getById: async (id: number): Promise<PrtyFacilityDto> => {
    const res = await prtyClient.get<ApiEnvelope<PrtyFacilityDto>>(`/facilities/${id}`);
    return res.data.data;
  },

  create: async (body: PrtyFacilityCreateRequest): Promise<PrtyFacilityDto> => {
    const res = await prtyClient.post<ApiEnvelope<PrtyFacilityDto>>("/facilities", body);
    return res.data.data;
  },

  update: async (id: number, body: PrtyFacilityUpdateRequest): Promise<PrtyFacilityDto> => {
    const res = await prtyClient.put<ApiEnvelope<PrtyFacilityDto>>(
      `/facilities/${id}`,
      body,
    );
    return res.data.data;
  },

  delete: async (id: number): Promise<void> => {
    await prtyClient.delete(`/facilities/${id}`);
  },
};
