/**
 * Derives the `image` query value for `GET /api/v1/image/file?image=…` from a stored `filePath`.
 * Supports:
 * - Lily-style `?image=…`
 * - File-service / upload `?relativePath=…` (URL-encoded)
 * - Plain relative storage paths (`folder/uuid.png`)
 */
export function extractStoredFileName(filePath: string): string {
  const trimmed = filePath.trim();
  if (!trimmed) return "";

  const fromQuery = (s: string): string | null => {
    const q = s.indexOf("?");
    if (q < 0) return null;
    const params = new URLSearchParams(s.slice(q));
    const image = params.get("image");
    if (image) return image;
    const rel = params.get("relativePath");
    if (rel) return rel;
    return null;
  };

  // Resolve `?relativePath=` / `?image=` from the raw string first so odd prefixes
  // (e.g. a port pasted into the path) do not break `new URL()`-based parsing.
  const fromRawQuery = fromQuery(trimmed);
  if (fromRawQuery) return fromRawQuery;

  try {
    const base =
      typeof window !== "undefined" ? window.location.origin : "http://local";
    const u = new URL(trimmed, base);
    const imageParam = u.searchParams.get("image");
    if (imageParam) return imageParam;
    const relativePathParam = u.searchParams.get("relativePath");
    if (relativePathParam) return relativePathParam;

    const parts = u.pathname.split("/").filter(Boolean);
    const last = parts[parts.length - 1];
    // …/api/file/v1/file?relativePath=… — if query was stripped, last segment would wrongly be "file"
    if (
      last === "file" &&
      (u.pathname.endsWith("/api/file/v1/file") ||
        u.pathname.endsWith("/api/v1/image/file"))
    ) {
      return "";
    }
    return last ?? trimmed;
  } catch {
    const qp = fromQuery(trimmed);
    if (qp) return qp;
    const noQuery = trimmed.split("?")[0] ?? trimmed;
    const seg = noQuery.split("/").filter(Boolean).pop();
    return seg ?? trimmed;
  }
}
