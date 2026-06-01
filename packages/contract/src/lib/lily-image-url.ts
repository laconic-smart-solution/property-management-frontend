import { appEnv } from "@repo/config/public-env";

/**
 * Make `data.fileUrl` from `POST /image/file` usable in the browser (`<img src>`).
 */
export function normalizeLilyImageFileUrl(fileUrl: string): string {
  const t = fileUrl.trim();
  if (!t) {
    return t;
  }
  if (/^https?:\/\//i.test(t)) {
    return t;
  }
  const withPort = t.match(/^(\d{2,5})(\/.+)/);
  if (withPort) {
    const origin = (appEnv.fileApiOrigin || appEnv.lilyApiOrigin).replace(/\/$/, "");
    try {
      const u = new URL(origin.includes("://") ? origin : `http://${origin}`);
      return `${u.protocol}//${u.hostname}:${withPort[1]}${withPort[2]}`;
    } catch {
      return t;
    }
  }
  if (t.startsWith("/")) {
    return `${(appEnv.fileApiOrigin || appEnv.lilyApiOrigin).replace(/\/$/, "")}${t}`;
  }
  return t;
}
