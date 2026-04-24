import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import {
  createBrowserRouter,
  Navigate,
  RouterProvider,
} from "react-router-dom";
import { ModuleDevThemeShell } from "@repo/ui";
import "../../../packages/ui/src/styles/globals.css";
import { maintenanceServiceRoutes } from "@maintenance-service/routes";

const router = createBrowserRouter([
  { path: "/", element: <Navigate to="/maintenance" replace /> },
  maintenanceServiceRoutes,
]);

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ModuleDevThemeShell storageKey="maintenance-service-dev-theme">
      <RouterProvider router={router} />
    </ModuleDevThemeShell>
  </StrictMode>,
);
