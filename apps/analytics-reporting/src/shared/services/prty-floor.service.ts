import { prtyOccupancyClient } from "../api/prty-occupancy-client";
import type { PrtyApiEnvelope } from "../types/prty-occupancy-api.types";

export type PrtyFloorLayoutDto = {
  id?: number;
  layout?: string;
  displayName?: string;
  floorNumber?: number | null;
};

export const prtyFloorService = {
  getById: async (id: number): Promise<PrtyFloorLayoutDto> => {
    const res = await prtyOccupancyClient.get<PrtyApiEnvelope<PrtyFloorLayoutDto>>(
      `/floors/${id}`,
    );
    return res.data.data;
  },
};
