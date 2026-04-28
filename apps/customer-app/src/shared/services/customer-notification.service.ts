import { customerCommClient } from "@customer-app/shared/api/customer-comm-client";
import { isUnreadNotification } from "@customer-app/shared/lib/customer-notification.utils";
import type {
  CommApiEnvelope,
  CustomerNotification,
  CustomerNotificationReadAllResponse,
  CustomerNotificationReadRequest,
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
    const rows = await customerNotificationService.page({
      pageNumber: 1,
      pageSize,
      sortBy: "createdAt",
      sortOrder: "DESC",
      filter: { recipientAuthServerUserId },
    });
    return rows.filter((row) => isUnreadNotification(row));
  },

  markRead: async (
    notificationId: number,
    body: CustomerNotificationReadRequest,
  ): Promise<CustomerNotification> => {
    const res = await customerCommClient.post<CommApiEnvelope<CustomerNotification>>(
      `/notifications/${notificationId}/read`,
      body,
    );
    return res.data.data;
  },

  markAllRead: async (
    body: CustomerNotificationReadRequest,
  ): Promise<CustomerNotificationReadAllResponse> => {
    const res = await customerCommClient.post<
      CommApiEnvelope<CustomerNotificationReadAllResponse>
    >("/notifications/read-all", body);
    return res.data.data;
  },
};
