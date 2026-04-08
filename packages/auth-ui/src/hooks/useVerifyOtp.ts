import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { authService } from "../shared/services/auth.service";
import {
  getAuthErrorMessage,
  useAuthResendOtpMutation,
  useAuthVerifyOtpMutation,
} from "../shared/queries/auth.query";
import { resolvePostLoginRedirect } from "../lib/redirect";
import { useAuthStore } from "../store/auth.store";

export function useVerifyOtp() {
  const navigate = useNavigate();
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
        navigate(`/reset-password?email=${encodeURIComponent(email)}&token=${encodeURIComponent(accessToken)}`);
        return;
      }

      login({
        accessToken,
        refreshToken,
        user: { id: String(res.userId), email: res.email, name: res.email, role: "customer" },
      });
      try {
        const me = await authService.getMe();
        const user = {
          id: String(me.userId ?? res.userId),
          email: String(me.email ?? res.email),
          name: String(me.fullName ?? res.email),
          role: String(me.role).toUpperCase() === "ADMIN" ? ("admin" as const) : ("customer" as const),
          avatarUrl: me.profilePictureUrl ?? null,
          phoneNumber: me.phoneNumber ?? null,
          profilePictureUrl: me.profilePictureUrl ?? null,
        };
        login({ accessToken, refreshToken, user });
        window.location.assign(resolvePostLoginRedirect(user, returnUrl));
      } catch {
        window.location.assign(
          resolvePostLoginRedirect(
            { id: String(res.userId), email: res.email, name: res.email, role: "customer" },
            returnUrl,
          ),
        );
      }
    } catch (e: unknown) {
      setError(getAuthErrorMessage(e, "OTP verification failed. Please try again."));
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
