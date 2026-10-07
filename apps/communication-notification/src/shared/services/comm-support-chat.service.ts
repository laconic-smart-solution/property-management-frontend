import { commClient } from "@communication-notification/shared/api/comm-client";
import type { ChatMessage } from "@repo/ui";
import type {
  CommApiEnvelope,
  SupportChatMessage,
  SupportChatConversation,
  SupportMessagePageRequest,
  SupportConversationPageRequest,
  SendSupportMessageRequest,
} from "@communication-notification/shared/types/comm-api.types";

function toSenderId(authId: string | null | undefined): number {
  const raw = String(authId ?? "");
  const asNumber = Number(raw);
  if (Number.isFinite(asNumber) && asNumber > 0) return asNumber;
  let hash = 0;
  for (let i = 0; i < raw.length; i += 1) {
    hash = (hash * 31 + raw.charCodeAt(i)) >>> 0;
  }
  return hash || 1;
}

function toChatMessage(row: SupportChatMessage): ChatMessage {
  const senderId = toSenderId(row.senderAuthServerUserId);
  const authId = row.senderAuthServerUserId?.trim() || null;
  return {
    messageId: row.id,
    message: row.message ?? "",
    file: null,
    createdAt: row.createdAt,
    status: row.status,
    event: null,
    senderAuthServerUserId: authId,
    sender: {
      senderId,
      profileUrl: "",
      isAdmin: row.senderRole === "ADMIN",
      name: row.senderName?.trim() || row.senderAuthServerUserId || "Unknown",
    },
  };
}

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

  pageMessages: async (body: SupportMessagePageRequest): Promise<ChatMessage[]> => {
    const res = await commClient.post<CommApiEnvelope<SupportChatMessage[]>>(
      "/support-chats/messages/pageable",
      body,
    );
    const rows = Array.isArray(res.data.data) ? res.data.data : [];
    return rows.map(toChatMessage);
  },

  sendMessage: async (body: SendSupportMessageRequest): Promise<ChatMessage> => {
    const res = await commClient.post<CommApiEnvelope<SupportChatMessage>>(
      "/support-chats/messages",
      body,
    );
    return toChatMessage(res.data.data);
  },
};
