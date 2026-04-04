/// <reference types="vite/client" />

/** Used by `@repo/property-management` `prtyClient` when bundled into the host. */
interface ImportMetaEnv {
  readonly VITE_APP_API_BASE_URL?: string;
  readonly VITE_PRTY_API_BASE_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
