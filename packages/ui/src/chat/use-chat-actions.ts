import { useCallback } from "react";
import type { ChatMessage } from "./chat.types";
import { useChatStore } from "./chat-store";

export function useChatActions(
  updateMessage: (message: ChatMessage) => void,
  removeMessage: (messageId: number) => void,
  onEdit?: (messageId: number, newMessage: string, senderId: number) => void,
  onDelete?: (messageId: number, senderId: number) => void,
) {
  const handleDelete = useCallback(
    (messageId: number, senderId: number) => {
      const msg = useChatStore.getState().messages.find((m) => m.messageId === messageId);
      if (!msg) return;

      if (msg.status === "DELETED") {
        removeMessage(messageId);
      } else {
        updateMessage({ ...msg, status: "DELETED" });
      }

      onDelete?.(messageId, senderId);
    },
    [removeMessage, updateMessage, onDelete],
  );

  const handleEdit = useCallback(
    (messageId: number, newMessage: string, senderId: number) => {
      const msg = useChatStore.getState().messages.find((m) => m.messageId === messageId);
      if (!msg) return;

      updateMessage({ ...msg, message: newMessage, status: "EDITED" });
      onEdit?.(messageId, newMessage, senderId);
    },
    [updateMessage, onEdit],
  );

  return { handleDelete, handleEdit };
}
