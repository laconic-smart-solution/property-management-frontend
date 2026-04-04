/**
 * Absolute path to the monorepo root (parent of `packages/`).
 * Used by Vite `envDir` so all apps load the same root `.env*` files.
 */
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export const monorepoRootEnvDir = path.resolve(__dirname, "../..");
