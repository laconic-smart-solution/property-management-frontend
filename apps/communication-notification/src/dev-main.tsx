import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import {
  createBrowserRouter,
  Navigate,
  RouterProvider,
} from "react-router-dom";
import "../../../packages/ui/src/styles/globals.css";
import { communicationNotificationRoutes } from "@communication-notification/routes";

const router = createBrowserRouter([
  {
    path: "/",
    element: <Navigate to="/communications/announcements" replace />,
  },
  communicationNotificationRoutes,
]);

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
);
