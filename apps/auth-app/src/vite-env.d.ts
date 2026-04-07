/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_AUTH_MODE?: "demo" | "api";
  readonly VITE_AUTH_API_URL?: string;
  readonly VITE_ADMIN_APP_URL?: string;
  readonly VITE_CUSTOMER_APP_URL?: string;
  /** Comma-separated origins allowed for ?returnUrl= after login */
  readonly VITE_TRUSTED_RETURN_ORIGINS?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
