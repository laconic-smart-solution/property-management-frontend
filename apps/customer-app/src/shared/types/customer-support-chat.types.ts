export type SupportConversationStatus = "OPEN" | "CLOSED";

export type CustomerSupportConversation = {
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
};

export type ResolveCustomerSupportRoomRequest = {
  customerAuthServerUserId: string;
  customerName?: string;
  propertyId?: number;
  propertyLabel?: string;
};

export type CommApiEnvelope<T> = {
  success: boolean;
  message?: string;
  data: T;
  meta?: unknown;
};
