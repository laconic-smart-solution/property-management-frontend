import { monorepoRootEnvDir } from "@repo/config/monorepo-root.mjs";
import path from "path";
import { fileURLToPath } from "url";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  envDir: monorepoRootEnvDir,
  plugins: [react()],
  optimizeDeps: {
    include: ["html2pdf.js", "three"],
  },
  resolve: {
    alias: {
      "@customer-app": path.resolve(__dirname, "./src"),
      "@property-management": path.resolve(__dirname, "../property-management/src"),
      "@analytics-reporting": path.resolve(__dirname, "../analytics-reporting/src"),
      "@booking-reservation": path.resolve(__dirname, "../booking-reservation/src"),
      "@repo/hooks": path.resolve(__dirname, "../../packages/hooks/src"),
    },
    dedupe: ["react", "react-dom", "react/jsx-runtime", "react/jsx-dev-runtime"],
  },
  server: { host: "::", port: 7007 },
  preview: { host: "0.0.0.0", port: 7007 },
  root: ".",
});
