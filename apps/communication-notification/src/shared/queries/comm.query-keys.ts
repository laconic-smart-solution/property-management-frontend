export const commKeys = {
  announcements: {
    all: () => ["comm", "announcements"] as const,
    page: (body: string) => ["comm", "announcements", "page", body] as const,
    detail: (id: number) => ["comm", "announcements", "detail", id] as const,
  },
  supportChats: {
    all: () => ["comm", "support-chats"] as const,
    allConversations: () => ["comm", "support-chats", "conversations"] as const,
    conversationsPage: (body: string) => ["comm", "support-chats", "conversations", body] as const,
    messagesPage: (roomId: string, body: string) =>
      ["comm", "support-chats", "messages", roomId, body] as const,
  },
};
