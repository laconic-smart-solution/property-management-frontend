import { customerCommClient } from "@customer-app/shared/api/customer-comm-client";
import { isActivePublishedAnnouncement } from "@customer-app/shared/lib/customer-announcement.utils";
import type {
  CommApiEnvelope,
  CustomerAnnouncement,
} from "@customer-app/shared/types/customer-announcement.types";

export const customerAnnouncementService = {
  listPublished: async (): Promise<CustomerAnnouncement[]> => {
    const res = await customerCommClient.post<
      CommApiEnvelope<CustomerAnnouncement[]>
    >(
      "/announcements/pageable",
      {
        pageNumber: 1,
        pageSize: 200,
        sortBy: "publishDate",
        sortOrder: "DESC",
        filter: { status: "PUBLISHED" },
      },
    );

    return res.data.data.filter(isActivePublishedAnnouncement);
  },
};
