import { useQuery } from "@tanstack/react-query";
import { customerAnnouncementService } from "@customer-app/shared/services/customer-announcement.service";
import { customerKeys } from "@customer-app/shared/queries/customer.query-keys";

export function useCustomerPublishedAnnouncements(options: { enabled?: boolean } = {}) {
  const { enabled = true } = options;
  return useQuery({
    queryKey: customerKeys.announcements.list(),
    queryFn: () => customerAnnouncementService.listPublished(),
    enabled,
  });
}
