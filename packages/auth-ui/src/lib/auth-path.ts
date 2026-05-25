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

/**
 * Auth path segment for flat admin routes (`login`) vs customer `/:organizationCode/login`.
 * Use with {@link joinAuthPath} via `useAuthJoinPath`'s `join` callback (pass segment only).
 */
export function orgScopedAuthSegment(
  orgCode: string | undefined,
  segment: string,
): string {
  const s = segment.replace(/^\/+|\/+$/g, "").trim();
  if (!s) return "";
  const o = orgCode?.trim();
  return o ? `${o}/${s}` : s;
}
