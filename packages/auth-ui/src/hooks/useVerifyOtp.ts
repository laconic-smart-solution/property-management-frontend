import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useAuthJoinPath } from "./useAuthJoinPath";
import { authService } from "../shared/services/auth.service";
import {
  getAuthErrorMessage,
  useAuthResendOtpMutation,
  useAuthVerifyOtpMutation,
} from "../shared/queries/auth.query";
import { resolvePostLoginRedirect } from "../lib/redirect";
import { useAuthStore } from "../store/auth.store";
import { useRouteOrganizationCode } from "./useRouteOrganizationCode";

export function useVerifyOtp() {
  const navigate = useNavigate();
  const join = useAuthJoinPath();
  const routeOrgCode = useRouteOrganizationCode();
  const [searchParams] = useSearchParams();
  const login = useAuthStore((s) => s.login);
  const [error, setError] = useState<string | null>(null);
  const verifyMutation = useAuthVerifyOtpMutation();
  const resendMutation = useAuthResendOtpMutation();

  const mode = searchParams.get("mode");
  const returnUrl = searchParams.get("returnUrl");
  const isForgotPasswordFlow = mode === "forgot";

  const verify = async (email: string, otp: string) => {
    setError(null);
    try {
      const res = await verifyMutation.mutateAsync({ email, otp });
      const accessToken = res.token.access_token;
      const refreshToken = res.token.refresh_token;

      if (isForgotPasswordFlow) {
        navigate(
          `${join("/reset-password")}?email=${encodeURIComponent(email)}&token=${encodeURIComponent(accessToken)}`,
        );
        return;
      }

      login({
        accessToken,
        refreshToken,
        user: {
          id: String(res.userId),
          email: res.email,
          name: res.email,
          role: "customer",
        },
      });
      try {
        const me = await authService.getMe(String(res.userId));
        const fullName = `${String(me.firstName ?? "").trim()} ${String(me.lastName ?? "").trim()}`.trim();
        const user = {
          id: String(me.id ?? res.userId),
          email: String(me.email ?? res.email),
          name: fullName || String(me.username ?? res.email),
          role:
            String(me.roleName).toLowerCase() === "admin"
              ? ("admin" as const)
              : ("customer" as const),
          roleId: me.roleId ?? (String(me.roleName).toLowerCase().includes("admin") ? 2 : undefined),
          roleName: me.roleName,
          avatarUrl: null,
          phoneNumber: null,
          profilePictureUrl: null,
        };
        login({ accessToken, refreshToken, user });
        window.location.assign(
          resolvePostLoginRedirect(user, returnUrl, {
            orgCode: routeOrgCode,
          }),
        );
      } catch {
        window.location.assign(
          resolvePostLoginRedirect(
            {
              id: String(res.userId),
              email: res.email,
              name: res.email,
              role: "customer",
            },
            returnUrl,
            { orgCode: routeOrgCode },
          ),
        );
      }
    } catch (e: unknown) {
      setError(
        getAuthErrorMessage(e, "OTP verification failed. Please try again."),
      );
    }
  };

  const resend = async (email: string) => {
    setError(null);
    try {
      await resendMutation.mutateAsync(email);
    } catch (e: unknown) {
      setError(getAuthErrorMessage(e, "Failed to resend OTP."));
    }
  };

  return {
    verify,
    resend,
    isVerifying: verifyMutation.isPending,
    isResending: resendMutation.isPending,
    error,
    clearError: () => setError(null),
  };
}
