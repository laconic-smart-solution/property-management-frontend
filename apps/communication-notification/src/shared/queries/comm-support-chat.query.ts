import { useQuery } from "@tanstack/react-query";
import { commKeys } from "@communication-notification/shared/queries/comm.query-keys";
import { commSupportChatService } from "@communication-notification/shared/services/comm-support-chat.service";
import type { SupportConversationPageRequest } from "@communication-notification/shared/types/comm-api.types";

export function useSupportChatConversationsPage(body: SupportConversationPageRequest) {
  return useQuery({
    queryKey: commKeys.supportChats.conversationsPage(JSON.stringify(body)),
    queryFn: () => commSupportChatService.pageConversations(body),
  });
}
