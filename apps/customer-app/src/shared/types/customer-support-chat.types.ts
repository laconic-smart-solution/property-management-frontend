export type SupportConversationStatus = "OPEN" | "CLOSED";

export type CustomerSupportConversation = {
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
  organizationId?: number | null;
  organizationName?: string | null;
};

export type ResolveCustomerSupportRoomRequest = {
  customerAuthServerUserId: string;
  customerName?: string;
  propertyId?: number;
  propertyLabel?: string;
  /** One room per (customer, organization) when set. */
  organizationId?: number;
};

export type CommApiEnvelope<T> = {
  success: boolean;
  message?: string;
  data: T;
  meta?: unknown;
};

export type SupportMessageStatus = "SENT" | "DELIVERED" | "READ" | "DELETED" | "EDITED";
export type SupportSenderRole = "CUSTOMER" | "ADMIN" | "SYSTEM";
export type SortOrder = "ASC" | "DESC";

export type CustomerSupportMessage = {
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
};

export type CustomerSupportMessageFilter = {
  roomId?: string;
  senderAuthServerUserId?: string;
  senderRole?: SupportSenderRole;
  status?: SupportMessageStatus;
};

export type CustomerSupportMessagePageRequest = {
  pageNumber: number;
  pageSize: number;
  sortBy?: string;
  sortOrder?: SortOrder;
  filter?: CustomerSupportMessageFilter;
};

export type SendCustomerSupportMessageRequest = {
  conversationId?: number;
  roomId?: string;
  senderAuthServerUserId: string;
  senderName: string;
  senderRole: SupportSenderRole;
  message: string;
  status?: SupportMessageStatus;
};

