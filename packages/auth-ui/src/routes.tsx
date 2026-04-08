import type { RouteObject } from "react-router-dom";
import { ForgotPasswordPage } from "./pages/ForgotPasswordPage";
import { LoginPage } from "./pages/LoginPage";
import { LogoutPage } from "./pages/LogoutPage";
import { ResetPasswordPage } from "./pages/ResetPasswordPage";
import { SignUpPage } from "./pages/SignUpPage";
import { VerifyOtpPage } from "./pages/VerifyOtpPage";

/**
 * Mount at the root of each host SPA (admin + customer). Paths: `/login`, `/forgot-password`, `/logout`.
 */
export const authShellRoutes: RouteObject[] = [
  { path: "login", element: <LoginPage /> },
  { path: "sign-up", element: <SignUpPage /> },
  { path: "forgot-password", element: <ForgotPasswordPage /> },
  { path: "verify-otp", element: <VerifyOtpPage /> },
  { path: "reset-password", element: <ResetPasswordPage /> },
  { path: "logout", element: <LogoutPage /> },
];
