import type { ChatMessage } from "./chat.types";

function normAuthId(value: string): string {
  return value.trim().toLowerCase();
}

/** Whether `b` is from the same person as `a` (avatar grouping). */
export function chatMessagesShareSender(a: ChatMessage, b: ChatMessage): boolean {
  const aAuth = a.senderAuthServerUserId?.trim();
  const bAuth = b.senderAuthServerUserId?.trim();
  if (aAuth && bAuth) return normAuthId(aAuth) === normAuthId(bAuth);
  return a.sender.senderId === b.sender.senderId;
}

export function chatMessageIsFromCurrentUser(
  message: ChatMessage,
  currentUserId: number,
  currentUserAuthServerUserId?: string | null,
): boolean {
  const cur = currentUserAuthServerUserId?.trim();
  const sender = message.senderAuthServerUserId?.trim();
  if (cur && sender) return normAuthId(cur) === normAuthId(sender);
  return message.sender.senderId === currentUserId;
}
