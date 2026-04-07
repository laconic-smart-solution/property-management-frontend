import type { RouteObject } from "react-router-dom";
import { ForgotPasswordPage } from "./pages/ForgotPasswordPage";
import { LoginPage } from "./pages/LoginPage";
import { LogoutPage } from "./pages/LogoutPage";

/**
 * Mount at the root of each host SPA (admin + customer). Paths: `/login`, `/forgot-password`, `/logout`.
 */
export const authShellRoutes: RouteObject[] = [
  { path: "login", element: <LoginPage /> },
  { path: "forgot-password", element: <ForgotPasswordPage /> },
  { path: "logout", element: <LogoutPage /> },
];
