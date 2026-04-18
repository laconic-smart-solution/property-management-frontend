/** Build `ws(s)://host/chat/:roomId` style URLs (Jobonic-compatible). */
export function buildChatWebSocketUrl(wsBase: string, roomId: string): string {
  const base = String(wsBase ?? "").trim().replace(/\/$/, "");
  const id = String(roomId ?? "").trim().replace(/^\/+/, "");
  if (!base || !id) return "";
  return `${base}/chat/${encodeURIComponent(id)}`;
}
