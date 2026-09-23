import { monorepoRootEnvDir } from "@repo/config/monorepo-root.mjs";
import path from "path";
import { fileURLToPath } from "url";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  envDir: monorepoRootEnvDir,
  plugins: [react()],
  resolve: {
    alias: {
      "@workspace": path.resolve(__dirname, "./src"),
      "@analytics-reporting": path.resolve(__dirname, "../analytics-reporting/src"),
      "@property-management": path.resolve(__dirname, "../property-management/src"),
      "@contract-agreement": path.resolve(__dirname, "../contract-agreement/src"),
      "@rental-service": path.resolve(__dirname, "../rental-service/src"),
      "@service-offer": path.resolve(__dirname, "../service-offer/src"),
    },
    dedupe: [
      "react",
      "react-dom",
      "react/jsx-runtime",
      "react/jsx-dev-runtime",
    ],
  },
  server: { host: "::", port: 5181 },
  root: ".",
});
