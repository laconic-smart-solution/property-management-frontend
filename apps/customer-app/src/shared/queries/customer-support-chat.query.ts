import { useQuery } from "@tanstack/react-query";
import { customerKeys } from "@customer-app/shared/queries/customer.query-keys";
import { customerSupportChatService } from "@customer-app/shared/services/customer-support-chat.service";
import type { CustomerSupportMessagePageRequest } from "@customer-app/shared/types/customer-support-chat.types";

export function useCustomerSupportChatMessages(
  roomId: string,
  options: { enabled?: boolean } = {},
) {
  const enabled = options.enabled ?? true;
  const body: CustomerSupportMessagePageRequest = {
    pageNumber: 1,
    pageSize: 200,
    sortBy: "createdAt",
    sortOrder: "ASC",
    filter: {
      roomId,
    },
  };

  return useQuery({
    queryKey: customerKeys.supportChats.messagesPage(roomId, JSON.stringify(body)),
    queryFn: () => customerSupportChatService.pageMessages(body),
    enabled: enabled && roomId.trim().length > 0,
  });
}
