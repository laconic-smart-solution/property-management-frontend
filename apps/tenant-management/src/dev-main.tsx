import { PermissionAuthorizationProvider } from "@repo/admin-access";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import {
  createBrowserRouter,
  Navigate,
  RouterProvider,
} from "react-router-dom";
import "../../../packages/ui/src/styles/globals.css";
import { tenantManagementRoutes } from "@tenant-management/routes";

const router = createBrowserRouter([
  { path: "/", element: <Navigate to="/tenants" replace /> },
  tenantManagementRoutes,
]);

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <PermissionAuthorizationProvider>
      <RouterProvider router={router} />
    </PermissionAuthorizationProvider>
  </StrictMode>,
);
