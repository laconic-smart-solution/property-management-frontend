import { create } from "zustand";
import type { ChatMessage } from "./chat.types";

export type ChatStoreState = {
  messages: ChatMessage[];
  socketId: string;
  setSocketId: (socketId: string) => void;
  setMessages: (messages: ChatMessage[]) => void;
  addMessage: (message: ChatMessage) => void;
  updateMessage: (message: ChatMessage) => void;
  replaceMessage: (targetId: number, nextMessage: ChatMessage) => void;
  removeMessage: (messageId: number) => void;
  checkMessage: (messageId: number) => boolean;
  clear: () => void;
};

export const useChatStore = create<ChatStoreState>((set, get) => ({
  messages: [],
  socketId: "",
  setSocketId: (socketId) => set({ socketId }),
  setMessages: (messages) => set({ messages }),
  addMessage: (message) =>
    set((state) => ({ messages: [...state.messages, message] })),
  updateMessage: (message) =>
    set((state) => ({
      messages: state.messages.map((m) =>
        m.messageId === message.messageId ? message : m,
      ),
    })),
  replaceMessage: (targetId, nextMessage) =>
    set((state) => {
      const idx = state.messages.findIndex((m) => m.messageId === targetId);
      if (idx === -1) {
        if (!state.messages.some((m) => m.messageId === nextMessage.messageId)) {
          return { messages: [...state.messages, nextMessage] };
        }
        return state;
      }
      const clone = [...state.messages];
      clone[idx] = nextMessage;
      return { messages: clone };
    }),
  removeMessage: (messageId) =>
    set((state) => ({
      messages: state.messages.filter((m) => m.messageId !== messageId),
    })),
  checkMessage: (messageId) =>
    get().messages.some((m) => m.messageId === messageId),
  clear: () => set({ messages: [], socketId: "" }),
}));
