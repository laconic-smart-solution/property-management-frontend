import { PermissionAuthorizationProvider } from "@repo/admin-access";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import {
  createBrowserRouter,
  Navigate,
  RouterProvider,
} from "react-router-dom";
import "../../../packages/ui/src/styles/globals.css";
import { propertyManagementRoutes } from "@property-management/routes";

const router = createBrowserRouter([
  { path: "/", element: <Navigate to="/properties" replace /> },
  propertyManagementRoutes,
]);

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <PermissionAuthorizationProvider>
      <RouterProvider router={router} />
    </PermissionAuthorizationProvider>
  </StrictMode>,
);
