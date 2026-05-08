export type AnnouncementPriority = "NORMAL" | "IMPORTANT" | "URGENT";
export type AnnouncementStatus = "DRAFT" | "PUBLISHED" | "EXPIRED";

export type AnnouncementActionType = "POLL" | "ACK" | "PAYMENT" | "CTA";
export type AnnouncementActionStatus = "PENDING" | "COMPLETED";

export interface CustomerAnnouncement {
  id: number;
  title: string;
  body: string;
  priority: AnnouncementPriority;
  publishDate: string;
  publishTime: string;
  expiryDate?: string;
  expiryTime?: string;
  status: AnnouncementStatus;

  requiresAction?: boolean;
  actionType?: AnnouncementActionType | null;
  actionConfigJson?: string | null;
  actionStatus?: AnnouncementActionStatus | null;
  actionCompletedAt?: string | null;
}

export interface CommApiEnvelope<T> {
  success: boolean;
  message?: string;
  data: T;
  meta?: unknown;
}
