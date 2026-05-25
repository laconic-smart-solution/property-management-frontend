import { prtyOccupancyClient } from "../api/prty-occupancy-client";
import type {
  AvailabilityQueryParams,
  AvailabilityResponseDto,
} from "../types/prty-availability-api.types";
import type { PrtyApiEnvelope } from "../types/prty-occupancy-api.types";

export const prtyAvailabilityService = {
  getAvailability: async (
    params: AvailabilityQueryParams,
  ): Promise<AvailabilityResponseDto> => {
    const res = await prtyOccupancyClient.get<PrtyApiEnvelope<AvailabilityResponseDto>>(
      "/availability",
      {
        params: {
          date: params.date,
          ...(params.projectId != null ? { projectId: params.projectId } : {}),
          ...(params.buildingId != null ? { buildingId: params.buildingId } : {}),
          ...(params.floorId != null ? { floorId: params.floorId } : {}),
          ...(params.unitType ? { unitType: params.unitType } : {}),
          ...(params.status ? { status: params.status } : {}),
        },
      },
    );
    return res.data.data;
  },
};
