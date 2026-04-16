import { propertyManagementClient } from "@repo/booking-reservation";
import { toTnntPageResult } from "@tenant-management/shared/lib/tnnt-page.utils";
import type {
  TnntApiEnvelope,
  TnntPageResult,
  TnntPrtyUnitDto,
  TnntPrtyUnitPageRequest,
} from "@tenant-management/shared/types/tnnt-api.types";

export const tnntPrtyUnitService = {
  page: async (
    body: TnntPrtyUnitPageRequest,
  ): Promise<TnntPageResult<TnntPrtyUnitDto>> => {
    const res = await propertyManagementClient.post<TnntApiEnvelope<TnntPrtyUnitDto[]>>(
      "/units/pageable",
      body,
    );
    const rows = res.data.data;
    return toTnntPageResult(
      Array.isArray(rows) ? rows : [],
      res.data.meta,
      { pageNumber: body.pageNumber, pageSize: body.pageSize },
    );
  },
};
