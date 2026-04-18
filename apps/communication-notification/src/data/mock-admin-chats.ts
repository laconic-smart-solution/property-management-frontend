import type { ChatConversationSummary } from "@repo/ui";

/** Placeholder until admin chat inbox API exists. */
export const MOCK_ADMIN_CHAT_CONVERSATIONS: ChatConversationSummary[] = [
  {
    id: "demo-tenant-a",
    title: "Alex Rivera",
    subtitle: "Unit 12B · Siam Square Hub",
    lastMessagePreview: "Can we schedule an extra access fob?",
    unreadCount: 2,
  },
  {
    id: "demo-tenant-b",
    title: "Jordan Lee",
    subtitle: "Meeting room booking",
    lastMessagePreview: "Thanks, that works for us.",
    unreadCount: 0,
  },
];
