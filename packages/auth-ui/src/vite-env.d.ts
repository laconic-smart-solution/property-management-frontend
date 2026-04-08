/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_BASE_URL?: string;
  readonly VITE_AUTH_MODE?: "demo" | "api";
  /** API origin for auth + SSO endpoints (defaults to `@repo/config` baseURL). */
  readonly VITE_AUTH_API_URL?: string;
  /** Preferred auth/user API origin. */
  readonly VITE_AUTH_SERVER_URL?: string;
  /** Used by SSO login/verify OTP requests (`X-Application-Code`). */
  readonly VITE_APPLICATION_CODE?: string;
  /** Role id used for sign-up create account payload (`/api/users/v1/accounts`). */
  readonly VITE_TENANT_ROLE_ID?: string;
  readonly VITE_ADMIN_APP_URL?: string;
  readonly VITE_CUSTOMER_APP_URL?: string;
  readonly VITE_AUTH_APP_URL?: string;
  readonly VITE_TRUSTED_RETURN_ORIGINS?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
