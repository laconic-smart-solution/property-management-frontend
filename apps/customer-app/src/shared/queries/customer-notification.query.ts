import { useQuery } from "@tanstack/react-query";
import { customerKeys } from "@customer-app/shared/queries/customer.query-keys";
import { customerNotificationService } from "@customer-app/shared/services/customer-notification.service";

export function useCustomerRecentNotifications(
  recipientAuthServerUserId: string | undefined,
  options: { enabled?: boolean; pageSize?: number } = {},
) {
  const { enabled = true, pageSize = 5 } = options;
  const userId = String(recipientAuthServerUserId ?? "");
  return useQuery({
    queryKey: customerKeys.notifications.recent(userId),
    queryFn: () => customerNotificationService.listRecent(userId, pageSize),
    enabled: enabled && userId.trim().length > 0,
  });
}

export function useCustomerUnreadNotifications(
  recipientAuthServerUserId: string | undefined,
  options: { enabled?: boolean; pageSize?: number } = {},
) {
  const { enabled = true, pageSize = 20 } = options;
  const userId = String(recipientAuthServerUserId ?? "");
  return useQuery({
    queryKey: customerKeys.notifications.unread(userId),
    queryFn: () => customerNotificationService.listRecentUnread(userId, pageSize),
    enabled: enabled && userId.trim().length > 0,
  });
}
