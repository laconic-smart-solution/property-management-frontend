import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import {
  createBrowserRouter,
  Navigate,
  RouterProvider,
} from "react-router-dom";
import { roleAndPermissionRoutes } from "@role-and-permission/routes";
import "../../../packages/ui/src/styles/globals.css";

const router = createBrowserRouter([
  { path: "/", element: <Navigate to="/users/roles" replace /> },
  roleAndPermissionRoutes,
]);

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
);
