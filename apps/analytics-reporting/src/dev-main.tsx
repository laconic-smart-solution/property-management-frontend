import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import {
  createBrowserRouter,
  Navigate,
  RouterProvider,
} from "react-router-dom";
import { ModuleDevThemeShell } from "@repo/ui";
import "../../../packages/ui/src/styles/globals.css";
import { analyticsReportingRoutes } from "@analytics-reporting/routes";

const router = createBrowserRouter([
  { path: "/", element: <Navigate to="/analytics" replace /> },
  analyticsReportingRoutes,
]);

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ModuleDevThemeShell storageKey="analytics-reporting-dev-theme">
      <RouterProvider router={router} />
    </ModuleDevThemeShell>
  </StrictMode>,
);
