import axios from "axios";
import { appEnv } from "@repo/config/public-env";
import { getAccessToken } from "@repo/auth-shared";
import { isActivePublishedAnnouncement } from "@customer-app/shared/lib/customer-announcement.utils";
import type {
  CommApiEnvelope,
  CustomerAnnouncement,
} from "@customer-app/shared/types/customer-announcement.types";

const commClient = axios.create({
  baseURL: `${appEnv.baseURL}/api/comm/v1`,
  headers: { "Content-Type": "application/json" },
});

commClient.interceptors.request.use((config) => {
  const token = getAccessToken();
  if (token) {
    config.headers = config.headers ?? {};
    (config.headers as Record<string, string>).Authorization =
      `Bearer ${token}`;
  }
  return config;
});

export const customerAnnouncementService = {
  listPublished: async (): Promise<CustomerAnnouncement[]> => {
    const res = await commClient.post<CommApiEnvelope<CustomerAnnouncement[]>>(
      "/announcements/pageable",
      {
        pageNumber: 1,
        pageSize: 200,
        sortBy: "publishDate",
        sortOrder: "DESC",
        filter: { status: "PUBLISHED" },
      },
    );

    return res.data.data;
  },
};
