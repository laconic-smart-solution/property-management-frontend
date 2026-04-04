import { prtyClient } from "@property-management/shared/api/prty-client";
import type { PrtyInfoResponse } from "@property-management/shared/types/prty-api.types";

/** GET `/info` — OpenAPI returns `Record<string, string>`. */
export const prtyInfoService = {
  getInfo: async (): Promise<PrtyInfoResponse> => {
    const res = await prtyClient.get<PrtyInfoResponse>("/info");
    return res.data && typeof res.data === "object" ? res.data : {};
  },
};
