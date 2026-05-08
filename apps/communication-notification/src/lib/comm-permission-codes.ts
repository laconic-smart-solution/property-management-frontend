/**
 * Lily RBAC codes (`lily-backend/src/main/resources/seed/permissions.json`) for Communications.
 */
export const COMM_PERM = {
  viewAnnouncements: "communications.view.announcements",
  announcementPage: "communications.announcement.page",
  announcementRead: "communications.announcement.read",
  announcementCreate: "communications.announcement.create",
  announcementUpdate: "communications.announcement.update",
  announcementDelete: "communications.announcement.delete",
  viewChats: "communications.view.chats",
  viewChatThread: "communications.view.chat-thread",
  supportConversationList: "communications.support-chat.conversation.list",
  supportMessageList: "communications.support-chat.message.list",
  supportMessageSend: "communications.support-chat.message.send",
  supportMessageEdit: "communications.support-chat.message.edit",
  supportMessageDelete: "communications.support-chat.message.delete",
} as const;
