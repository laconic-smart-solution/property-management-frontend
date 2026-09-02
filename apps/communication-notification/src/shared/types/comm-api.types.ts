export type AnnouncementPriority = "NORMAL" | "IMPORTANT" | "URGENT";
export type AnnouncementStatus = "DRAFT" | "PUBLISHED" | "EXPIRED";
export type AnnouncementEntityType = "PROJECT" | "BUILDING" | "FLOOR" | "UNIT";
export type AnnouncementActionType = "POLL" | "ACK" | "PAYMENT" | "CTA";
export type SortOrder = "ASC" | "DESC";

export interface Announcement {
  id: number;
  createdAt: string;
  updatedAt: string;
  entityType?: AnnouncementEntityType;
  entityId?: number;
  createdBy: number;
  title: string;
  body: string;
  priority: AnnouncementPriority;
  sendEmail?: boolean;
  requiresAction?: boolean;
  actionType?: AnnouncementActionType | null;
  actionConfigJson?: string | null;
  publishDate: string;
  publishTime: string;
  expiryDate?: string;
  expiryTime?: string;
  status: AnnouncementStatus;
}

export interface CreateAnnouncementRequest {
  entityType?: AnnouncementEntityType;
  entityId?: number;
  createdBy: number;
  title: string;
  body: string;
  priority: AnnouncementPriority;
  sendEmail?: boolean;
  requiresAction?: boolean;
  actionType?: AnnouncementActionType | null;
  actionConfigJson?: string | null;
  publishDate: string;
  publishTime: string;
  expiryDate?: string;
  expiryTime?: string;
  status: AnnouncementStatus;
}

export type UpdateAnnouncementRequest = CreateAnnouncementRequest;

export interface AnnouncementFilter {
  entityType?: AnnouncementEntityType;
  entityId?: number;
  createdBy?: number;
  title?: string;
  priority?: AnnouncementPriority;
  publishDate?: string;
  publishTime?: string;
  expiryDate?: string;
  expiryTime?: string;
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

export type SupportMessageStatus = "SENT" | "DELIVERED" | "READ" | "DELETED" | "EDITED";
export type SupportSenderRole = "CUSTOMER" | "ADMIN" | "SYSTEM";

export interface SupportChatMessage {
  id: number;
  createdAt: string;
  updatedAt: string;
  conversationId: number;
  roomId: string;
  senderAuthServerUserId?: string | null;
  senderName?: string | null;
  senderRole: SupportSenderRole;
  message: string;
  status: SupportMessageStatus;
  readByAdmin?: boolean | null;
  readByCustomer?: boolean | null;
}

export interface SupportMessageFilter {
  roomId?: string;
  senderAuthServerUserId?: string;
  senderRole?: SupportSenderRole;
  status?: SupportMessageStatus;
}

export interface SupportMessagePageRequest {
  pageNumber: number;
  pageSize: number;
  sortBy?: string;
  sortOrder?: SortOrder;
  filter?: SupportMessageFilter;
}

export interface SendSupportMessageRequest {
  conversationId?: number;
  roomId?: string;
  senderAuthServerUserId: string;
  senderName: string;
  senderRole: SupportSenderRole;
  message: string;
  status?: SupportMessageStatus;
}

