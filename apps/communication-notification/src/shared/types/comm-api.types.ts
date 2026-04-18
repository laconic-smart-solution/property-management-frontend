export type AnnouncementPriority = "NORMAL" | "IMPORTANT" | "URGENT";
export type AnnouncementAudience = "ALL_TENANTS" | "OWNERS" | "STAFF";
export type AnnouncementStatus = "DRAFT" | "PUBLISHED" | "EXPIRED";
export type SortOrder = "ASC" | "DESC";

export interface Announcement {
  id: number;
  createdAt: string;
  updatedAt: string;
  projectId: number;
  createdBy: number;
  title: string;
  body: string;
  priority: AnnouncementPriority;
  targetAudience: AnnouncementAudience;
  publishDate: string;
  expiryDate?: string;
  status: AnnouncementStatus;
}

export interface CreateAnnouncementRequest {
  projectId: number;
  createdBy: number;
  title: string;
  body: string;
  priority: AnnouncementPriority;
  targetAudience: AnnouncementAudience;
  publishDate: string;
  expiryDate: string;
  status: AnnouncementStatus;
}

export type UpdateAnnouncementRequest = CreateAnnouncementRequest;

export interface AnnouncementFilter {
  projectId?: number;
  createdBy?: number;
  title?: string;
  priority?: AnnouncementPriority;
  targetAudience?: AnnouncementAudience;
  publishDate?: string;
  expiryDate?: string;
  status?: AnnouncementStatus;
}

export interface AnnouncementPageRequest {
  pageNumber: number;
  pageSize: number;
  sortBy?: string;
  sortOrder?: SortOrder;
  filter?: AnnouncementFilter;
}

export interface CommApiEnvelope<T> {
  success: boolean;
  code?: string | number;
  message?: string;
  data: T;
  meta?: unknown;
}

export interface CommPageResult<T> {
  data: T[];
  totalCount: number;
  totalPages: number;
}

export type SupportConversationStatus = "OPEN" | "CLOSED";

export interface SupportChatConversation {
  id: number;
  roomId: string;
  customerAuthServerUserId: string;
  customerName?: string | null;
  adminAuthServerUserId?: string | null;
  adminName?: string | null;
  propertyId?: number | null;
  propertyLabel?: string | null;
  lastMessagePreview?: string | null;
  lastMessageAt?: string | null;
  unreadForAdmin?: number | null;
  unreadForCustomer?: number | null;
  status: SupportConversationStatus;
}

export interface SupportConversationFilter {
  roomId?: string;
  customerAuthServerUserId?: string;
  adminAuthServerUserId?: string;
  propertyId?: number;
  status?: SupportConversationStatus;
}

export interface SupportConversationPageRequest {
  pageNumber: number;
  pageSize: number;
  sortBy?: string;
  sortOrder?: SortOrder;
  filter?: SupportConversationFilter;
}
