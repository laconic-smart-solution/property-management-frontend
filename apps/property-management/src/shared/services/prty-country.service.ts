import { prtyClient } from "@property-management/shared/api/prty-client";
import type {
  ApiEnvelope,
  PrtyCountryCreateRequest,
  PrtyCountryDto,
  PrtyCountryUpdateRequest,
} from "@property-management/shared/types/prty-api.types";

export const prtyCountryService = {
  getAll: async (): Promise<PrtyCountryDto[]> => {
    const res = await prtyClient.get<ApiEnvelope<PrtyCountryDto[]>>("/countries");
    const data = res.data.data;
    return Array.isArray(data) ? data : [];
  },

  getById: async (id: number): Promise<PrtyCountryDto> => {
    const res = await prtyClient.get<ApiEnvelope<PrtyCountryDto>>(`/countries/${id}`);
    return res.data.data;
  },

  create: async (body: PrtyCountryCreateRequest): Promise<PrtyCountryDto> => {
    const res = await prtyClient.post<ApiEnvelope<PrtyCountryDto>>("/countries", body);
    return res.data.data;
  },

  update: async (id: number, body: PrtyCountryUpdateRequest): Promise<PrtyCountryDto> => {
    const res = await prtyClient.put<ApiEnvelope<PrtyCountryDto>>(
      `/countries/${id}`,
      body,
    );
    return res.data.data;
  },

  delete: async (id: number): Promise<void> => {
    await prtyClient.delete(`/countries/${id}`);
  },
};
