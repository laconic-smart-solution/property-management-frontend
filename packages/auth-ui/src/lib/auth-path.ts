/**
 * Joins an optional route prefix (e.g. org segment) with an auth segment (`login`, `sign-up`).
 * Produces stable absolute paths beginning with `/`.
 */
export function joinAuthPath(prefix: string, path: string): string {
  const normPrefix = prefix.replace(/^\/+|\/+$/g, "").trim();
  const normPath = path.replace(/^\/+/, "").trim();
  if (!normPath) {
    return normPrefix ? `/${normPrefix}` : "/";
  }
  return normPrefix ? `/${normPrefix}/${normPath}` : `/${normPath}`;
}
