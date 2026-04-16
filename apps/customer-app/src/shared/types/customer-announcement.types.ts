export type AnnouncementPriority = "NORMAL" | "IMPORTANT" | "URGENT";
export type AnnouncementStatus = "DRAFT" | "PUBLISHED" | "EXPIRED";

export interface CustomerAnnouncement {
  id: number;
  createdAt: string;
  updatedAt: string;
  projectId: number;
  createdBy: number;
  title: string;
  body: string;
  priority: AnnouncementPriority;
  targetAudience: "ALL_TENANTS" | "OWNERS" | "STAFF";
  publishDate: string;
  expiryDate?: string;
  status: AnnouncementStatus;
}

export interface CommApiEnvelope<T> {
  success: boolean;
  message?: string;
  data: T;
  meta?: unknown;
}
