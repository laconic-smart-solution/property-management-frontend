import { prtyClient } from "@property-management/shared/api/prty-client";
import type {
  ApiEnvelope,
  DayPassPackageDto,
  DayPassPackageReplaceRequest,
} from "@property-management/shared/types/prty-api.types";

export const prtyDayPassPackageService = {
  listByUnit: async (unitId: number): Promise<DayPassPackageDto[]> => {
    const res = await prtyClient.get<ApiEnvelope<DayPassPackageDto[]>>(
      `/units/${unitId}/day-pass-packages`,
    );
    const data = res.data.data;
    return Array.isArray(data) ? data : [];
  },

  replaceForUnit: async (
    unitId: number,
    body: DayPassPackageReplaceRequest,
  ): Promise<DayPassPackageDto[]> => {
    const res = await prtyClient.put<ApiEnvelope<DayPassPackageDto[]>>(
      `/units/${unitId}/day-pass-packages`,
      body,
    );
    const data = res.data.data;
    return Array.isArray(data) ? data : [];
  },
};
