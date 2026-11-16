/**
 * Derives the `image` query value for `GET /api/v1/image/file?image=…` from a stored `filePath`.
 * Supports:
 * - Lily-style `?image=…`
 * - File-service / upload `?relativePath=…` (URL-encoded)
 * - Plain relative storage paths (`folder/uuid.png`) — keeps the folder prefix
 */
export function extractStoredFileName(filePath: string): string {
  const trimmed = filePath.trim();
  if (!trimmed) return "";

  const fromQuery = (s: string): string | null => {
    const q = s.indexOf("?");
    if (q < 0) return null;
    const params = new URLSearchParams(s.slice(q));
    const image = params.get("image");
    if (image) return stripUploadsPrefix(image);
    const rel = params.get("relativePath");
    if (rel) return stripUploadsPrefix(rel);
    return null;
  };

  const fromRawQuery = fromQuery(trimmed);
  if (fromRawQuery) return fromRawQuery;

  const hostless = trimmed.match(/^\d{2,5}\/(.+)/);
  if (hostless?.[1]) {
    const rest = hostless[1];
    const q = fromQuery(`/${rest}`);
    if (q) return q;
  }

  if (!/^https?:\/\//i.test(trimmed) && !trimmed.startsWith("/") && trimmed.includes("/")) {
    if (!trimmed.includes("?") && !trimmed.includes("://")) {
      return stripUploadsPrefix(trimmed.replace(/\\/g, "/"));
    }
  }

  try {
    const base =
      typeof window !== "undefined" ? window.location.origin : "http://local";
    const u = new URL(trimmed, base);
    const imageParam = u.searchParams.get("image");
    if (imageParam) return stripUploadsPrefix(imageParam);
    const relativePathParam = u.searchParams.get("relativePath");
    if (relativePathParam) return stripUploadsPrefix(relativePathParam);

    const path = u.pathname.replace(/^\/+/, "").replace(/\\/g, "/");
    if (
      path.endsWith("api/file/v1/file") ||
      path.endsWith("api/v1/image/file")
    ) {
      return "";
    }
    if (path.startsWith("api/")) {
      const last = path.split("/").filter(Boolean).pop();
      return last ?? trimmed;
    }
    return stripUploadsPrefix(path) || trimmed;
  } catch {
    const qp = fromQuery(trimmed);
    if (qp) return qp;
    const noQuery = trimmed.split("?")[0] ?? trimmed;
    return stripUploadsPrefix(noQuery.replace(/\\/g, "/")) || trimmed;
  }
}

function stripUploadsPrefix(value: string): string {
  let n = value.trim().replace(/\\/g, "/");
  while (n.startsWith("/")) n = n.slice(1);
  if (n.startsWith("uploads/")) n = n.slice("uploads/".length);
  return n;
}
