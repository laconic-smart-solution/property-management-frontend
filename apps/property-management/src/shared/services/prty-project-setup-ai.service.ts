import { prtyClient } from "@property-management/shared/api/prty-client";
import type {
  ApiEnvelope,
  PrtyProjectSetupAiChatRequest,
  PrtyProjectSetupAiChatResponse,
} from "@property-management/shared/types/prty-api.types";

export const prtyProjectSetupAiService = {
  chat: async (body: PrtyProjectSetupAiChatRequest): Promise<PrtyProjectSetupAiChatResponse> => {
    const res = await prtyClient.post<ApiEnvelope<PrtyProjectSetupAiChatResponse>>(
      "/ai/project-setup/chat",
      body,
    );
    return res.data.data;
  },
};
