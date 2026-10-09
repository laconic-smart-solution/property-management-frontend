/** Absolute in-app path (platform-wide customer routes, no org prefix). */
export function appHref(path = ""): string {
  const trimmed = path.replace(/^\/+/, "");
  return trimmed === "" ? "/" : `/${trimmed}`;
}
