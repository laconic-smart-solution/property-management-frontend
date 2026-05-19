export type CustomerNotificationStatus =
  | "UNREAD"
  | "READ"
  | "SENT"
  | "DELIVERED"
  | "PENDING"
  | "FAILED";
export type CustomerNotificationType =
  | "BOOKING_STATUS"
  | "ANNOUNCEMENT"
  | "BOOKING"
  | "INVOICE"
  | "MAINTENANCE"
  | "INFO"
  | "SUCCESS"
  | string;
export type CustomerNotificationSortOrder = "ASC" | "DESC";

export type CustomerNotification = {
  id: number;
  createdAt?: string;
  updatedAt?: string;
  recipientAuthServerUserId?: string;
  title?: string;
  body?: string;
  type?: CustomerNotificationType;
  status?: CustomerNotificationStatus;
  sourceService?: string;
  eventType?: string;
  /** REST may return string; WebSocket payloads often use number. */
  referenceId?: string | number;
  relatedEntityType?: string;
  relatedEntityId?: string | number;
  payloadJson?: string;
  websocketPushed?: boolean;
};

export type CustomerNotificationFilter = {
  recipientAuthServerUserId?: string;
  type?: CustomerNotificationType;
  status?: CustomerNotificationStatus;
  sourceService?: string;
  eventType?: string;
  referenceId?: string;
  relatedEntityType?: string;
  relatedEntityId?: number;
  websocketPushed?: boolean;
};

export type CustomerNotificationPageRequest = {
  pageNumber: number;
  pageSize: number;
  sortBy?: string;
  sortOrder?: CustomerNotificationSortOrder;
  filter?: CustomerNotificationFilter;
};

export type CommApiEnvelope<T> = {
  success: boolean;
  message?: string;
  data: T;
  meta?: unknown;
};

export type CustomerNotificationReadRequest = {
  recipientAuthServerUserId: string;
};

export type CustomerNotificationReadAllResponse = {
  updatedCount: number;
};
