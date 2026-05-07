import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import {
  createBrowserRouter,
  Navigate,
  RouterProvider,
} from "react-router-dom";
import "../../../packages/ui/src/styles/globals.css";
import { contractAgreementRoutes } from "@contract-agreement/routes";

const router = createBrowserRouter([
  { path: "/", element: <Navigate to="/contracts" replace /> },
  contractAgreementRoutes,
]);

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
);
