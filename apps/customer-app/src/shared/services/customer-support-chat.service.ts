import { customerCommClient } from "@customer-app/shared/api/customer-comm-client";
import type {
  CommApiEnvelope,
  CustomerSupportConversation,
  ResolveCustomerSupportRoomRequest,
} from "@customer-app/shared/types/customer-support-chat.types";

export const customerSupportChatService = {
  resolveRoom: async (
    body: ResolveCustomerSupportRoomRequest,
  ): Promise<CustomerSupportConversation> => {
    const res = await customerCommClient.post<
      CommApiEnvelope<CustomerSupportConversation>
    >("/support-chats/customer-room", body);
    return res.data.data;
  },
};
