import { useEffect, useRef } from "react";
import { normalizeSocketChatPayload } from "./socket-payload";
import { useChatStore } from "./chat-store";

const DEFAULT_MAX_RETRIES = 5;

export type UseChatSocketOptions = {
  /** Full WebSocket URL; when empty, no connection is opened. */
  url: string | null | undefined;
  enabled?: boolean;
  maxRetries?: number;
  /** Fired when payload includes `event === "CHAT_ROOM_UPDATED"` (invalidate queries in the app). */
  onChatRoomUpdated?: () => void;
};

/**
 * Jobonic-style chat socket: reconnect with exponential backoff, merge payloads into {@link useChatStore}.
 */
export function useChatSocket(options: UseChatSocketOptions) {
  const { url, enabled = true, maxRetries = DEFAULT_MAX_RETRIES, onChatRoomUpdated } =
    options;

  const addMessage = useChatStore((s) => s.addMessage);
  const checkMessage = useChatStore((s) => s.checkMessage);
  const updateMessage = useChatStore((s) => s.updateMessage);

  const socketRef = useRef<WebSocket | null>(null);
  const retryCountRef = useRef(0);
  const reconnectTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const socketGenerationRef = useRef(0);

  useEffect(() => {
    const normalizedUrl = url?.trim();
    if (!enabled || !normalizedUrl) return;

    const generation = socketGenerationRef.current + 1;
    socketGenerationRef.current = generation;
    let isMounted = true;

    const clearReconnect = () => {
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
        reconnectTimeoutRef.current = null;
      }
    };

    // Force fresh connection for each room/url change.
    clearReconnect();
    retryCountRef.current = 0;
    if (socketRef.current) {
      socketRef.current.close(1000, "Room changed");
      socketRef.current = null;
    }

    const connect = () => {
      if (!isMounted || socketGenerationRef.current !== generation) return;
      const socket = new WebSocket(normalizedUrl);
      socketRef.current = socket;

      socket.onopen = () => {
        if (socketGenerationRef.current !== generation) return;
        retryCountRef.current = 0;
      };

      socket.onmessage = (event) => {
        let parsed: unknown;
        try {
          parsed = JSON.parse(event.data as string);
        } catch {
          return;
        }

        const record = parsed as Record<string, unknown>;
        if (record.event === "CHAT_ROOM_UPDATED") {
          onChatRoomUpdated?.();
        }

        const msg = normalizeSocketChatPayload(parsed);
        if (!msg) return;

        const merged: typeof msg = {
          ...msg,
          status: (record.status as typeof msg.status) ?? msg.status ?? "SENT",
        };

        if (!checkMessage(merged.messageId)) {
          addMessage({ ...merged, status: "SENT" });
        } else {
          updateMessage(merged);
        }
      };

      socket.onclose = (event) => {
        if (!isMounted) return;
        if (socketGenerationRef.current !== generation) return;
        if (socketRef.current !== socket) return;
        if (event.code === 1000) return;

        if (retryCountRef.current < maxRetries) {
          const delay = Math.min(1000 * 2 ** retryCountRef.current, 10_000);
          reconnectTimeoutRef.current = setTimeout(() => {
            retryCountRef.current += 1;
            connect();
          }, delay);
        }
      };
    };

    connect();

    return () => {
      isMounted = false;
      clearReconnect();
      if (socketRef.current) {
        socketRef.current.close(1000, "Cleanup");
        socketRef.current = null;
      }
    };
  }, [
    url,
    enabled,
    maxRetries,
    addMessage,
    checkMessage,
    updateMessage,
    onChatRoomUpdated,
  ]);

  const send = (data: unknown) => {
    const socket = socketRef.current;
    if (socket && socket.readyState === WebSocket.OPEN) {
      socket.send(JSON.stringify(data));
    }
  };

  return { send };
}
