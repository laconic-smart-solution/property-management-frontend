/**
 * Derives the `image` query value for `GET /api/v1/image/file?image=…` from a stored `filePath` / URL.
 */
export function extractStoredFileName(filePath: string): string {
  const trimmed = filePath.trim();
  if (!trimmed) return "";

  try {
    const base =
      typeof window !== "undefined" ? window.location.origin : "http://local";
    const u = new URL(trimmed, base);
    const imageParam = u.searchParams.get("image");
    if (imageParam) return imageParam;
    const parts = u.pathname.split("/").filter(Boolean);
    const last = parts[parts.length - 1];
    return last ?? trimmed;
  } catch {
    const noQuery = trimmed.split("?")[0] ?? trimmed;
    const seg = noQuery.split("/").filter(Boolean).pop();
    return seg ?? trimmed;
  }
}
