import { prtyOccupancyClient } from "../api/prty-occupancy-client";
import type {
  OccupancyLiveResponseDto,
  OccupancyTimeseriesResponseDto,
  PrtyApiEnvelope,
} from "../types/prty-occupancy-api.types";

export const prtyOccupancyService = {
  live: async (): Promise<OccupancyLiveResponseDto> => {
    const res = await prtyOccupancyClient.get<PrtyApiEnvelope<OccupancyLiveResponseDto>>(
      "/occupancy/live",
    );
    return res.data.data;
  },

  timeseries: async (params: {
    startDate: string;
    endDate: string;
    projectId?: number;
    buildingId?: number;
  }): Promise<OccupancyTimeseriesResponseDto> => {
    const res = await prtyOccupancyClient.get<PrtyApiEnvelope<OccupancyTimeseriesResponseDto>>(
      "/occupancy/timeseries",
      {
        params: {
          startDate: params.startDate,
          endDate: params.endDate,
          ...(params.projectId != null ? { projectId: params.projectId } : {}),
          ...(params.buildingId != null ? { buildingId: params.buildingId } : {}),
        },
      },
    );
    return res.data.data;
  },
};
