import { tnntClient } from "@tenant-management/shared/api/tnnt-client";
import type {
  TnntApiEnvelope,
  TnntOccupancyCreateRequest,
  TnntOccupancyDto,
} from "@tenant-management/shared/types/tnnt-api.types";

export const tnntOccupancyService = {
  listByCustomer: async (customerId: number): Promise<TnntOccupancyDto[]> => {
    const res = await tnntClient.get<TnntApiEnvelope<TnntOccupancyDto[]>>(
      `/customers/${customerId}/occupancies`,
    );
    const data = res.data.data;
    return Array.isArray(data) ? data : [];
  },

  create: async (body: TnntOccupancyCreateRequest): Promise<TnntOccupancyDto> => {
    const res = await tnntClient.post<TnntApiEnvelope<TnntOccupancyDto>>("/occupancies", body);
    return res.data.data;
  },

  delete: async (id: number): Promise<void> => {
    await tnntClient.delete(`/occupancies/${id}`);
  },
};
