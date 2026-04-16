import { customerCommClient } from "@customer-app/shared/api/customer-comm-client";
import type {
  CommApiEnvelope,
  CustomerNotification,
  CustomerNotificationPageRequest,
} from "@customer-app/shared/types/customer-notification.types";

export const customerNotificationService = {
  page: async (
    body: CustomerNotificationPageRequest,
  ): Promise<CustomerNotification[]> => {
    const res = await customerCommClient.post<
      CommApiEnvelope<CustomerNotification[]>
    >("/notifications/pageable", body);
    return Array.isArray(res.data.data) ? res.data.data : [];
  },

  listRecent: async (
    recipientAuthServerUserId: string,
    pageSize = 5,
  ): Promise<CustomerNotification[]> => {
    return customerNotificationService.page({
      pageNumber: 1,
      pageSize,
      sortBy: "createdAt",
      sortOrder: "DESC",
      filter: { recipientAuthServerUserId },
    });
  },

  listRecentUnread: async (
    recipientAuthServerUserId: string,
    pageSize = 20,
  ): Promise<CustomerNotification[]> => {
    return customerNotificationService.page({
      pageNumber: 1,
      pageSize,
      sortBy: "createdAt",
      sortOrder: "DESC",
      filter: { recipientAuthServerUserId, status: "UNREAD" },
    });
  },
};
