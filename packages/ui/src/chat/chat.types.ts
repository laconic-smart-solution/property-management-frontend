/** Aligns with Jobonic `JBN_ChatMessage_Status` for wire compatibility. */
export type ChatWireMessageStatus =
  | "SENT"
  | "DELIVERED"
  | "READ"
  | "DELETED"
  | "EDITED";

export type ChatMessageSender = {
  senderId: number;
  profileUrl: string;
  isAdmin: boolean;
  name: string;
};

/**
 * Core chat message shape (text, optional file, admin flag).
 * Business-only socket `event` values are ignored by shared UI.
 */
export type ChatMessage = {
  messageId: number;
  message: string;
  file: string | null;
  sender: ChatMessageSender;
  /** Stable identity from auth (socket / API); preferred over numeric `senderId` for `isMe`. */
  senderAuthServerUserId?: string | null;
  createdAt: string;
  status: ChatWireMessageStatus;
  /** Raw socket field; UI only treats `CHAT_ROOM_UPDATED` as a system line. */
  event?: string | null;
};

export type ChatMessageSendPayload = {
  message: string;
  senderId: number;
  status: ChatWireMessageStatus;
  file?: string | null;
  event?: string | null;
  isAdmin?: boolean;
};

export type ChatMessageEditDeleteSendPayload =
  | ChatMessageSendPayload
  | {
      messageId: number;
      status: ChatWireMessageStatus;
      senderId: number;
      message?: string;
      file?: string | null;
      event?: string | null;
      isAdmin?: boolean;
    };

export type ChatConversationSummary = {
  id: string;
  /** Room / counterparty label; API may send null. */
  title: string | null | undefined;
  subtitle?: string;
  avatarUrl?: string | null;
  lastMessagePreview?: string;
  unreadCount?: number;
};
