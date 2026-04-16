import { websocketServerURL } from "@repo/config/public-env";

const DEFAULT_WEBSOCKET_URL = "ws://localhost:8080";

function normalize(url: string | undefined): string {
  const raw = String(url ?? "").trim();
  if (!raw) return DEFAULT_WEBSOCKET_URL;
  return raw.replace(/\/$/, "");
}

const WEBSOCKET_URL = normalize(websocketServerURL);

export function createSocket(params: string): WebSocket {
  return new WebSocket(`${WEBSOCKET_URL}/${params.replace(/^\/+/, "")}`);
}
