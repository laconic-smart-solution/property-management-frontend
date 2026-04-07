import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { authService } from "../lib/auth.service";
import { resolvePostLoginRedirect } from "../lib/redirect";
import { useAuthStore } from "../store/auth.store";

export function useVerifyOtp() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const login = useAuthStore((s) => s.login);
  const [error, setError] = useState<string | null>(null);
  const [isVerifying, setIsVerifying] = useState(false);
  const [isResending, setIsResending] = useState(false);

  const mode = searchParams.get("mode");
  const returnUrl = searchParams.get("returnUrl");
  const isForgotPasswordFlow = mode === "forgot";

  const verify = async (email: string, otp: string) => {
    setIsVerifying(true);
    setError(null);
    try {
      const res = await authService.verifyOTP({ email, otp });
      const accessToken = res.token.access_token;
      const refreshToken = res.token.refresh_token;

      if (isForgotPasswordFlow) {
        navigate(
          `/reset-password?email=${encodeURIComponent(email)}&token=${encodeURIComponent(accessToken)}`,
        );
        return;
      }

      // Seed.
      login({
        accessToken,
        refreshToken,
        user: {
          id: String(res.userId),
          email: res.email,
          name: res.email,
          role: "customer",
          avatarUrl: null,
          phoneNumber: null,
          profilePictureUrl: null,
        },
      });

      try {
        const me = await authService.getMe();
        const user = {
          id: String(me.userId ?? res.userId),
          email: String(me.email ?? res.email),
          name: String(me.fullName ?? res.email),
          role:
            String(me.role).toUpperCase() === "ADMIN"
              ? ("admin" as const)
              : ("customer" as const),
          avatarUrl: me.profilePictureUrl ?? null,
          phoneNumber: me.phoneNumber ?? null,
          profilePictureUrl: me.profilePictureUrl ?? null,
        };
        login({ accessToken, refreshToken, user });
        const target = resolvePostLoginRedirect(user, returnUrl);
        window.location.assign(target);
      } catch {
        const target = resolvePostLoginRedirect(
          {
            id: String(res.userId),
            email: res.email,
            name: res.email,
            role: "customer",
          },
          returnUrl,
        );
        window.location.assign(target);
      }
    } catch (e: unknown) {
      const message =
        typeof e === "object" &&
        e !== null &&
        "response" in e &&
        typeof (e as { response?: { data?: { message?: string } } }).response?.data
          ?.message === "string"
          ? (e as { response?: { data?: { message?: string } } }).response?.data
              ?.message
          : e instanceof Error
            ? e.message
            : "OTP verification failed. Please try again.";
      setError(message);
    } finally {
      setIsVerifying(false);
    }
  };

  const resend = async (email: string) => {
    setIsResending(true);
    setError(null);
    try {
      await authService.resendOTP(email);
    } catch (e: unknown) {
      const message =
        typeof e === "object" &&
        e !== null &&
        "response" in e &&
        typeof (e as { response?: { data?: { message?: string } } }).response?.data
          ?.message === "string"
          ? (e as { response?: { data?: { message?: string } } }).response?.data
              ?.message
          : e instanceof Error
            ? e.message
            : "Failed to resend OTP.";
      setError(message);
    } finally {
      setIsResending(false);
    }
  };

  return { verify, resend, isVerifying, isResending, error, clearError: () => setError(null) };
}

