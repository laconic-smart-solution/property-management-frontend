import { customerCommClient } from "@customer-app/shared/api/customer-comm-client";
import type {
  CommApiEnvelope,
  CustomerAnnouncement,
} from "@customer-app/shared/types/customer-announcement.types";

export const customerAnnouncementService = {
  listActive: async (): Promise<CustomerAnnouncement[]> => {
    const res = await customerCommClient.get<CommApiEnvelope<CustomerAnnouncement[]>>(
      "/customer/announcements/active",
    );
    return res.data.data ?? [];
  },

  completeAction: async (
    announcementId: number,
    body: { selectedOptionId?: string } = {},
  ): Promise<void> => {
    await customerCommClient.post(`/customer/announcements/${announcementId}/action`, body);
  },
};
