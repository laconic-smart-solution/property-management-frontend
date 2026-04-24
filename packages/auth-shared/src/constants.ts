/** Shared cookie names — must match across auth, admin, and customer apps on the same site. */
export const AUTH_COOKIE_ACCESS = "laconic_access_token";
export const AUTH_COOKIE_REFRESH = "laconic_refresh_token";
export const AUTH_COOKIE_USER = "laconic_auth_user";
/** Selected org for admin / multi-tenant API calls (see {@link X_ORGANIZATION_ID_HEADER}). */
export const AUTH_COOKIE_ORGANIZATION_ID = "laconic_organization_id";

/** Sent on API requests when {@link AUTH_COOKIE_ORGANIZATION_ID} is set. */
export const X_ORGANIZATION_ID_HEADER = "x-organization-id";
