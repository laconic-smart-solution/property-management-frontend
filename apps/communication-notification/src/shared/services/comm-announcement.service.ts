import { commClient } from "@communication-notification/shared/api/comm-client";
import { toPageResult } from "@communication-notification/shared/lib/announcement.utils";
import type {
  Announcement,
  AnnouncementPageRequest,
  CommApiEnvelope,
  CommPageResult,
  CreateAnnouncementRequest,
  UpdateAnnouncementRequest,
} from "@communication-notification/shared/types/comm-api.types";

export const commAnnouncementService = {
  page: async (body: AnnouncementPageRequest): Promise<CommPageResult<Announcement>> => {
    const res = await commClient.post<CommApiEnvelope<Announcement[]>>(
      "/announcements/pageable",
      body,
    );
    return toPageResult(Array.isArray(res.data.data) ? res.data.data : [], body);
  },

  getById: async (id: number): Promise<Announcement> => {
    const res = await commClient.get<CommApiEnvelope<Announcement>>(
      `/announcements/${id}`,
    );
    return res.data.data;
  },

  create: async (body: CreateAnnouncementRequest): Promise<Announcement> => {
    const res = await commClient.post<CommApiEnvelope<Announcement>>(
      "/announcements",
      body,
    );
    return res.data.data;
  },

  update: async (id: number, body: UpdateAnnouncementRequest): Promise<Announcement> => {
    const res = await commClient.put<CommApiEnvelope<Announcement>>(
      `/announcements/${id}`,
      body,
    );
    return res.data.data;
  },

  delete: async (id: number): Promise<void> => {
    await commClient.delete(`/announcements/${id}`);
  },
};
