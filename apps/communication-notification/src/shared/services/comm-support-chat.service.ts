import { commClient } from "@communication-notification/shared/api/comm-client";
import type {
  CommApiEnvelope,
  SupportChatConversation,
  SupportConversationPageRequest,
} from "@communication-notification/shared/types/comm-api.types";

export const commSupportChatService = {
  pageConversations: async (
    body: SupportConversationPageRequest,
  ): Promise<SupportChatConversation[]> => {
    const res = await commClient.post<CommApiEnvelope<SupportChatConversation[]>>(
      "/support-chats/conversations/pageable",
      body,
    );
    return Array.isArray(res.data.data) ? res.data.data : [];
  },
};
