import { useQuery } from "@tanstack/react-query";
import { customerKeys } from "@customer-app/shared/queries/customer.query-keys";
import { customerSupportChatService } from "@customer-app/shared/services/customer-support-chat.service";
import type {
  CustomerSupportMessagePageRequest,
} from "@customer-app/shared/types/customer-support-chat.types";

/**
 * Resolves (or creates) the customer's room, scoped to one organization when given. Resolves once
 * per (userId, userName, organizationId); dedupes React Strict Mode / remounts.
 */
export function useCustomerSupportRoomResolve(
  userId: string,
  userName: string,
  organizationId?: number,
) {
  return useQuery({
    queryKey: customerKeys.supportChats.customerRoom(userId, userName, organizationId),
    queryFn: () =>
      customerSupportChatService.resolveRoom({
        customerAuthServerUserId: userId,
        customerName: userName || undefined,
        organizationId,
      }),
    enabled: userId.trim().length > 0,
    staleTime: Number.POSITIVE_INFINITY,
    gcTime: 1000 * 60 * 30,
  });
}

/** All of the customer's conversations, one per organization they deal with. */
export function useMyConversations(userId: string) {
  return useQuery({
    queryKey: customerKeys.supportChats.mine(userId),
    queryFn: () => customerSupportChatService.listMine(userId),
    enabled: userId.trim().length > 0,
    staleTime: 15_000,
  });
}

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
