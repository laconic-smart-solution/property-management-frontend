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
      "@communication-notification": path.resolve(__dirname, "./src"),
    },
    dedupe: ["react", "react-dom", "react/jsx-runtime", "react/jsx-dev-runtime"],
  },
  server: { host: "::", port: 5177 },
  root: ".",
});
