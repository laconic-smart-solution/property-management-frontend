import { commClient } from "@communication-notification/shared/api/comm-client";
import { MOCK_ANNOUNCEMENTS } from "@communication-notification/shared/mock/announcements";
import { toPageResult } from "@communication-notification/shared/lib/announcement.utils";
import type {
  Announcement,
  AnnouncementPageRequest,
  CommApiEnvelope,
  CommPageResult,
  CreateAnnouncementRequest,
  UpdateAnnouncementRequest,
} from "@communication-notification/shared/types/comm-api.types";

let localStore: Announcement[] = [...MOCK_ANNOUNCEMENTS];

function nextId(): number {
  return localStore.reduce((max, row) => Math.max(max, row.id), 0) + 1;
}

export const commAnnouncementService = {
  page: async (body: AnnouncementPageRequest): Promise<CommPageResult<Announcement>> => {
    try {
      const res = await commClient.post<CommApiEnvelope<Announcement[]>>(
        "/announcements/pageable",
        body,
      );
      return toPageResult(Array.isArray(res.data.data) ? res.data.data : [], body);
    } catch {
      return toPageResult(localStore, body);
    }
  },

  getById: async (id: number): Promise<Announcement> => {
    try {
      const res = await commClient.get<CommApiEnvelope<Announcement>>(`/announcements/${id}`);
      return res.data.data;
    } catch {
      const row = localStore.find((x) => x.id === id);
      if (!row) throw new Error("Announcement not found");
      return row;
    }
  },

  create: async (body: CreateAnnouncementRequest): Promise<Announcement> => {
    try {
      const res = await commClient.post<CommApiEnvelope<Announcement>>("/announcements", body);
      return res.data.data;
    } catch {
      const created: Announcement = {
        id: nextId(),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        ...body,
      };
      localStore = [created, ...localStore];
      return created;
    }
  },

  update: async (id: number, body: UpdateAnnouncementRequest): Promise<Announcement> => {
    try {
      const res = await commClient.put<CommApiEnvelope<Announcement>>(`/announcements/${id}`, body);
      return res.data.data;
    } catch {
      const idx = localStore.findIndex((x) => x.id === id);
      if (idx < 0) throw new Error("Announcement not found");
      const updated: Announcement = {
        ...localStore[idx],
        ...body,
        updatedAt: new Date().toISOString(),
      };
      localStore[idx] = updated;
      return updated;
    }
  },

  delete: async (id: number): Promise<void> => {
    try {
      await commClient.delete(`/announcements/${id}`);
      return;
    } catch {
      localStore = localStore.filter((x) => x.id !== id);
    }
  },
};
