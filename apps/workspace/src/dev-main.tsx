import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import {
  createBrowserRouter,
  Navigate,
  RouterProvider,
} from "react-router-dom";
import { workspaceRoutes } from "@workspace/routes";
import "../../../packages/ui/src/styles/globals.css";

const router = createBrowserRouter([
  { path: "/", element: <Navigate to="/workspace" replace /> },
  workspaceRoutes,
]);

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
);
