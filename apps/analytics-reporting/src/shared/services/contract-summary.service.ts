import { lilyContractClient } from "../api/lily-contract-client";
import type { ContractSummaryDto } from "../types/contract-summary-api.types";

export type LilyApiEnvelope<T> = {
  success: boolean;
  message?: string;
  data: T | null;
};

export const contractSummaryService = {
  summary: async (): Promise<ContractSummaryDto> => {
    const res = await lilyContractClient.get<LilyApiEnvelope<ContractSummaryDto>>(
      "/contracts/summary",
    );
    const payload = res.data;
    if (!payload.success || !payload.data) {
      throw new Error(payload.message ?? "Failed to load contract summary");
    }
    return payload.data;
  },
};
