/// <reference types="vite/client" />

/** Used by `@repo/property-management` `prtyClient` when bundled into the host. */
interface ImportMetaEnv {
  readonly VITE_APP_API_BASE_URL?: string;
  readonly VITE_PRTY_API_BASE_URL?: string;
  /** Customer app origin (wrong-role redirect), e.g. http://localhost:5175 */
  readonly VITE_CUSTOMER_APP_URL?: string;
  /** Lily backend (tax invoice prefill, etc.), e.g. http://localhost:8080 */
  readonly VITE_LILY_API_ORIGIN?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
