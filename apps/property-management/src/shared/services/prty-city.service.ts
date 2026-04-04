import { prtyClient } from "@property-management/shared/api/prty-client";
import type {
  ApiEnvelope,
  PrtyCityCreateRequest,
  PrtyCityDto,
  PrtyCityUpdateRequest,
} from "@property-management/shared/types/prty-api.types";

export const prtyCityService = {
  getAll: async (): Promise<PrtyCityDto[]> => {
    const res = await prtyClient.get<ApiEnvelope<PrtyCityDto[]>>("/cities");
    const data = res.data.data;
    return Array.isArray(data) ? data : [];
  },

  getById: async (id: number): Promise<PrtyCityDto> => {
    const res = await prtyClient.get<ApiEnvelope<PrtyCityDto>>(`/cities/${id}`);
    return res.data.data;
  },

  create: async (body: PrtyCityCreateRequest): Promise<PrtyCityDto> => {
    const res = await prtyClient.post<ApiEnvelope<PrtyCityDto>>("/cities", body);
    return res.data.data;
  },

  update: async (id: number, body: PrtyCityUpdateRequest): Promise<PrtyCityDto> => {
    const res = await prtyClient.put<ApiEnvelope<PrtyCityDto>>(`/cities/${id}`, body);
    return res.data.data;
  },

  delete: async (id: number): Promise<void> => {
    await prtyClient.delete(`/cities/${id}`);
  },
};
