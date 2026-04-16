import { useEffect, useRef, useState } from "react";
import { createSocket } from "@customer-app/shared/api/socket";
import { useCustomerNotificationStore } from "@customer-app/shared/providers/customer-notification.store";
import { customerNotificationService } from "@customer-app/shared/services/customer-notification.service";
import type { CustomerNotification } from "@customer-app/shared/types/customer-notification.types";

const MAX_RETRIES = 5;
const REFRESH_INTERVAL_MS = 60_000;

function decodeJwtSub(accessToken: string | undefined): string {
  const token = String(accessToken ?? "").trim();
  if (!token) return "";
  const parts = token.split(".");
  if (parts.length < 2) return "";
  try {
    const base64 = parts[1]!.replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64 + "=".repeat((4 - (base64.length % 4)) % 4);
    const json = atob(padded);
    const payload = JSON.parse(json) as { sub?: unknown };
    return typeof payload.sub === "string" ? payload.sub.trim() : "";
  } catch {
    return "";
  }
}

function encodeStompFrame(
  command: string,
  headers: Record<string, string> = {},
  body = "",
): string {
  const lines = [command];
  for (const [key, value] of Object.entries(headers)) {
    lines.push(`${key}:${value}`);
  }
  lines.push("", body);
  return `${lines.join("\n")}\u0000`;
}

function parseStompFrames(chunk: string): Array<{
  command: string;
  headers: Record<string, string>;
  body: string;
}> {
  const frames: Array<{ command: string; headers: Record<string, string>; body: string }> = [];
  const parts = chunk.split("\u0000");
  for (const raw of parts) {
    const frame = raw.trim();
    if (!frame) continue;
    const separator = frame.indexOf("\n\n");
    const headerBlock = separator >= 0 ? frame.slice(0, separator) : frame;
    const body = separator >= 0 ? frame.slice(separator + 2) : "";
    const headerLines = headerBlock.split("\n").filter(Boolean);
    if (headerLines.length === 0) continue;
    const command = headerLines[0]!.trim();
    const headers: Record<string, string> = {};
    for (let i = 1; i < headerLines.length; i += 1) {
      const line = headerLines[i]!;
      const idx = line.indexOf(":");
      if (idx <= 0) continue;
      headers[line.slice(0, idx)] = line.slice(idx + 1);
    }
    frames.push({ command, headers, body });
  }
  return frames;
}

function toNotificationPayload(raw: unknown): CustomerNotification | null {
  if (!raw || typeof raw !== "object") return null;
  const container = raw as { data?: unknown; event?: unknown };
  const candidate =
    container.event && container.data && typeof container.data === "object"
      ? container.data
      : raw;
  if (!candidate || typeof candidate !== "object") return null;
  const row = candidate as Partial<CustomerNotification>;
  if (typeof row.id !== "number" || !Number.isFinite(row.id)) return null;
  return row as CustomerNotification;
}

export function useCustomerNotificationSocket(
  authServerUserId: string | undefined,
  accessToken?: string,
) {
  const tokenSubject = decodeJwtSub(accessToken);
  const userId = tokenSubject || String(authServerUserId ?? "").trim();
  const socketRef = useRef<WebSocket | null>(null);
  const retryCountRef = useRef(0);
  const reconnectTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(
    null,
  );
  const refreshTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const [isConnected, setIsConnected] = useState(false);
  const [socketError, setSocketError] = useState<string | null>(null);

  const setHydrating = useCustomerNotificationStore((s) => s.setHydrating);
  const setError = useCustomerNotificationStore((s) => s.setError);
  const replaceFromApi = useCustomerNotificationStore((s) => s.replaceFromApi);
  const upsertRealtime = useCustomerNotificationStore((s) => s.upsertRealtime);
  const clear = useCustomerNotificationStore((s) => s.clear);

  useEffect(() => {
    if (!userId.trim()) {
      clear();
      setIsConnected(false);
      setSocketError(null);
      return;
    }

    let mounted = true;

    async function fetchAndSync() {
      if (!mounted) return;
      setHydrating(true);
      try {
        const rows = await customerNotificationService.listRecent(userId, 200);
        if (!mounted) return;
        replaceFromApi(rows);
      } catch {
        if (!mounted) return;
        setError("Could not sync notifications.");
        setHydrating(false);
      }
    }

    const cleanupTimers = () => {
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
        reconnectTimeoutRef.current = null;
      }
      if (refreshTimerRef.current) {
        clearInterval(refreshTimerRef.current);
        refreshTimerRef.current = null;
      }
    };

    const connect = () => {
      const socket = createSocket("notifications");
      socketRef.current = socket;

      socket.onopen = () => {
        if (!mounted) return;
        socket.send(
          encodeStompFrame("CONNECT", {
            "accept-version": "1.2,1.1,1.0",
            "heart-beat": "10000,10000",
          }),
        );
      };

      socket.onmessage = (event) => {
        if (!mounted) return;
        if (typeof event.data !== "string") return;
        try {
          const frames = parseStompFrames(event.data);
          if (frames.length === 0) {
            const parsed = JSON.parse(event.data) as unknown;
            const row = toNotificationPayload(parsed);
            if (row) upsertRealtime(row);
            return;
          }
          for (const frame of frames) {
            if (frame.command === "CONNECTED") {
              setIsConnected(true);
              setSocketError(null);
              retryCountRef.current = 0;
              socket.send(
                encodeStompFrame("SUBSCRIBE", {
                  id: `customer-notifications-${userId}`,
                  destination: `/topic/notifications/${userId}`,
                  ack: "auto",
                }),
              );
              continue;
            }
            if (frame.command === "MESSAGE") {
              const parsed = JSON.parse(frame.body) as unknown;
              const row = toNotificationPayload(parsed);
              if (row) upsertRealtime(row);
              continue;
            }
            if (frame.command === "ERROR") {
              setSocketError("Notification socket error.");
            }
          }
        } catch {
          /* ignore malformed payloads */
        }
      };

      socket.onerror = () => {
        if (!mounted) return;
        setIsConnected(false);
        setSocketError("Notification socket error.");
      };

      socket.onclose = (event) => {
        if (!mounted) return;
        setIsConnected(false);
        if (event.code === 1000) return;
        if (retryCountRef.current < MAX_RETRIES) {
          const delay = Math.min(1000 * 2 ** retryCountRef.current, 10000);
          reconnectTimeoutRef.current = setTimeout(() => {
            retryCountRef.current += 1;
            connect();
          }, delay);
        } else {
          setSocketError("Notification socket disconnected.");
        }
      };
    };

    void fetchAndSync();
    refreshTimerRef.current = setInterval(() => {
      void fetchAndSync();
    }, REFRESH_INTERVAL_MS);
    connect();

    return () => {
      mounted = false;
      cleanupTimers();
      const socket = socketRef.current;
      socketRef.current = null;
      if (socket) socket.close();
    };
  }, [clear, replaceFromApi, setError, setHydrating, upsertRealtime, userId]);

  return { isConnected, socketError };
}
