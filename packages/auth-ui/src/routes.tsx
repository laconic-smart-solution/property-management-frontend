import type { RouteObject } from "react-router-dom";
import { Navigate } from "react-router-dom";
import { ForgotPasswordPage } from "./pages/ForgotPasswordPage";
import { LoginPage } from "./pages/LoginPage";
import { LogoutPage } from "./pages/LogoutPage";
import { ResetPasswordPage } from "./pages/ResetPasswordPage";
import { SignUpPage } from "./pages/SignUpPage";
import { VerifyOtpPage } from "./pages/VerifyOtpPage";

/**
 * Mount at the root of each host SPA. Paths: `/login`, `/sign-up`, `/forgot-password`, `/logout`, etc.
 */
export const authShellRoutes: RouteObject[] = [
  { path: "login", element: <LoginPage /> },
  { path: "sign-up", element: <SignUpPage /> },
  { path: "forgot-password", element: <ForgotPasswordPage /> },
  { path: "verify-otp", element: <VerifyOtpPage /> },
  { path: "reset-password", element: <ResetPasswordPage /> },
  { path: "logout", element: <LogoutPage /> },
];

/**
 * Admin host: no self-service sign-up. `/sign-up` redirects to login for old links.
 * Pair with {@link AuthUiConfigProvider} `allowSignUp: false` to hide the login CTA.
 */
export const authShellRoutesAdminHost: RouteObject[] = [
  { path: "login", element: <LoginPage /> },
  { path: "sign-up", element: <Navigate to="../login" replace relative="path" /> },
  { path: "forgot-password", element: <ForgotPasswordPage /> },
  { path: "verify-otp", element: <VerifyOtpPage /> },
  { path: "reset-password", element: <ResetPasswordPage /> },
  { path: "logout", element: <LogoutPage /> },
];
