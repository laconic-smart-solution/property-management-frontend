import { useQuery } from "@tanstack/react-query";
import { commKeys } from "@communication-notification/shared/queries/comm.query-keys";
import { commSupportChatService } from "@communication-notification/shared/services/comm-support-chat.service";
import type {
  SupportConversationPageRequest,
  SupportMessagePageRequest,
} from "@communication-notification/shared/types/comm-api.types";

export function useSupportChatConversationsPage(body: SupportConversationPageRequest) {
  return useQuery({
    queryKey: commKeys.supportChats.conversationsPage(JSON.stringify(body)),
    queryFn: () => commSupportChatService.pageConversations(body),
  });
}

export function useSupportChatMessages(roomId: string, options: { enabled?: boolean } = {}) {
  const enabled = options.enabled ?? true;
  const body: SupportMessagePageRequest = {
    pageNumber: 1,
    pageSize: 200,
    sortBy: "createdAt",
    sortOrder: "ASC",
    filter: {
      roomId,
    },
  };

  return useQuery({
    queryKey: commKeys.supportChats.messagesPage(roomId, JSON.stringify(body)),
    queryFn: () => commSupportChatService.pageMessages(body),
    enabled: enabled && roomId.trim().length > 0,
  });
}
