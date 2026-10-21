import { customerCommClient } from "@customer-app/shared/api/customer-comm-client";
import type { ChatMessage } from "@repo/ui";
import type {
  CommApiEnvelope,
  CustomerSupportMessage,
  CustomerSupportMessagePageRequest,
  CustomerSupportConversation,
  ResolveCustomerSupportRoomRequest,
  SendCustomerSupportMessageRequest,
} from "@customer-app/shared/types/customer-support-chat.types";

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

function toChatMessage(row: CustomerSupportMessage): ChatMessage {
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

export const customerSupportChatService = {
  resolveRoom: async (
    body: ResolveCustomerSupportRoomRequest,
  ): Promise<CustomerSupportConversation> => {
    const res = await customerCommClient.post<
      CommApiEnvelope<CustomerSupportConversation>
    >("/support-chats/customer-room", body);
    return res.data.data;
  },

  /** All of my conversations, one per organization I deal with. */
  listMine: async (
    customerAuthServerUserId: string,
  ): Promise<CustomerSupportConversation[]> => {
    const res = await customerCommClient.get<
      CommApiEnvelope<CustomerSupportConversation[]>
    >("/support-chats/mine", { params: { customerAuthServerUserId } });
    return Array.isArray(res.data.data) ? res.data.data : [];
  },

  pageMessages: async (body: CustomerSupportMessagePageRequest): Promise<ChatMessage[]> => {
    const res = await customerCommClient.post<
      CommApiEnvelope<CustomerSupportMessage[]>
    >("/support-chats/messages/pageable", body);
    const rows = Array.isArray(res.data.data) ? res.data.data : [];
    return rows.map(toChatMessage);
  },

  sendMessage: async (
    body: SendCustomerSupportMessageRequest,
  ): Promise<ChatMessage> => {
    const res = await customerCommClient.post<
      CommApiEnvelope<CustomerSupportMessage>
    >("/support-chats/messages", body);
    return toChatMessage(res.data.data);
  },
};
