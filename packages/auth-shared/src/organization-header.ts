import { X_ORGANIZATION_ID_HEADER } from "./constants";
import { getAccessToken, readOrganizationIdFromCookie } from "./cookies";

/**
 * Adds {@link X_ORGANIZATION_ID_HEADER} when an org id is stored in the cookie.
 * Use on axios request configs or other clients that mirror the same rules.
 */
export function applyXOrganizationIdHeader(
  headers: Record<string, string | undefined>,
): void {
  const id = readOrganizationIdFromCookie();
  if (id) headers[X_ORGANIZATION_ID_HEADER] = id;
}

/**
 * Common JSON headers for `fetch` including Bearer and optional org context.
 */
export function buildAuthorizedJsonHeaders(options?: {
  /** When false, omits `x-organization-id` (e.g. org directory CRUD). Default true. */
  includeOrganizationId?: boolean;
}): Record<string, string> {
  const h: Record<string, string> = { "Content-Type": "application/json" };
  const token = getAccessToken();
  if (token) h.Authorization = `Bearer ${token}`;
  if (options?.includeOrganizationId !== false) {
    applyXOrganizationIdHeader(h);
  }
  return h;
}
