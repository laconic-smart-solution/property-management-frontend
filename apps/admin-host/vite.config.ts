import { monorepoRootEnvDir } from "@repo/config/monorepo-root.mjs";
import path from "path";
import { fileURLToPath } from "url";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "../..");

export default defineConfig({
  envDir: monorepoRootEnvDir,
  plugins: [react()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
      // Force a single module instance for shared React context / stores.
      // Deep `@property-management` (and sibling) aliases otherwise resolve
      // `@repo/*` via a second graph path and break context providers.
      "@repo/admin-access": path.resolve(repoRoot, "packages/admin-access/src"),
      "@repo/auth-ui": path.resolve(repoRoot, "packages/auth-ui/src"),
      "@repo/auth-shared": path.resolve(repoRoot, "packages/auth-shared/src"),
      "@repo/ui": path.resolve(repoRoot, "packages/ui/src"),
      react: path.resolve(repoRoot, "node_modules/react"),
      "react-dom": path.resolve(repoRoot, "node_modules/react-dom"),
      "@analytics-reporting": path.resolve(
        __dirname,
        "../analytics-reporting/src",
      ),
      "@workspace": path.resolve(__dirname, "../workspace/src"),
      "@property-management": path.resolve(
        __dirname,
        "../property-management/src",
      ),
      "@communication-notification": path.resolve(
        __dirname,
        "../communication-notification/src",
      ),
      "@contract-agreement": path.resolve(__dirname, "../contract-agreement/src"),
      "@rental-service": path.resolve(__dirname, "../rental-service/src"),
      "@tenant-management": path.resolve(__dirname, "../tenant-management/src"),
      "@booking-reservation": path.resolve(
        __dirname,
        "../booking-reservation/src",
      ),
      "@maintenance-service": path.resolve(
        __dirname,
        "../maintenance-service/src",
      ),
      "@role-and-permission": path.resolve(
        __dirname,
        "../role-and-permission/src",
      ),
      "@service-offer": path.resolve(__dirname, "../service-offer/src"),
    },
    dedupe: [
      "react",
      "react-dom",
      "react/jsx-runtime",
      "react/jsx-dev-runtime",
      "@repo/admin-access",
      "@repo/auth-ui",
      "@repo/auth-shared",
      "@repo/ui",
    ],
  },
  server: { host: "::", port: 7006 },
  preview: { host: "0.0.0.0", port: 7006 },
});
