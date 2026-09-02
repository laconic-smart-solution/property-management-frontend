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
  isViewerAdmin?: boolean,
): boolean {
  if (isViewerAdmin !== undefined && message.sender?.isAdmin !== undefined) {
    return Boolean(message.sender.isAdmin) === isViewerAdmin;
  }
  const cur = currentUserAuthServerUserId?.trim();
  const sender = message.senderAuthServerUserId?.trim();
  if (cur && sender) return normAuthId(cur) === normAuthId(sender);
  if (currentUserId > 0 && message.sender?.senderId > 0) {
    return message.sender.senderId === currentUserId;
  }
  return false;
}
