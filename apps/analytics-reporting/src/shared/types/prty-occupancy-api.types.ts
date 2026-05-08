export type OccupancyRollupDto = {
  totalUnits: number;
  occupiedUnits: number;
  occupancyRatePercent: number;
};

export type OccupancyBuildingBreakdownDto = {
  buildingId?: number;
  buildingName?: string;
  projectId?: number;
  projectName?: string;
  totalUnits: number;
  occupiedUnits: number;
  occupancyRatePercent: number;
};

export type OccupancyProjectBreakdownDto = {
  projectId?: number;
  projectName?: string;
  totalUnits: number;
  occupiedUnits: number;
  occupancyRatePercent: number;
};

export type OccupancyPeriodCompareDto = {
  currentPeriodLabel?: string;
  previousPeriodLabel?: string;
  currentPeriodAveragePercent?: number | null;
  previousPeriodAveragePercent?: number | null;
  changePercentPoints?: number | null;
};

export type OccupancyLiveResponseDto = {
  portfolio: OccupancyRollupDto;
  byProject: OccupancyProjectBreakdownDto[];
  byBuilding: OccupancyBuildingBreakdownDto[];
  monthOverMonth: OccupancyPeriodCompareDto;
};

export type OccupancyTimeseriesPointDto = {
  date: string;
  totalUnits: number;
  occupiedUnits: number;
  occupancyRatePercent: number;
  live: boolean;
};

export type OccupancyTimeseriesResponseDto = {
  points: OccupancyTimeseriesPointDto[];
};

export type PrtyApiEnvelope<T> = {
  success: boolean;
  data: T;
  message?: string;
};
