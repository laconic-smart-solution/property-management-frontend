import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { authService } from "../lib/auth.service";
import { resolvePostLoginRedirect } from "../lib/redirect";
import { useAuthStore } from "../store/auth.store";

export function useLogin() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const login = useAuthStore((s) => s.login);
  const [error, setError] = useState<string | null>(null);
  const [isPending, setIsPending] = useState(false);

  const returnUrl = searchParams.get("returnUrl");

  const mutate = async (credentials: { email: string; password: string }) => {
    setIsPending(true);
    setError(null);
    try {
      const res = await authService.signInToSSO(credentials);

      if (!res.otpVerified) {
        navigate(`/verify-otp?email=${encodeURIComponent(res.email)}`);
        return;
      }

      const accessToken = res.token.access_token;
      const refreshToken = res.token.refresh_token;

      // Seed auth state so authenticated requests can work immediately.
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
          role: String(me.role).toUpperCase() === "ADMIN" ? ("admin" as const) : ("customer" as const),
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
            : "Sign in failed. Please try again.";
      setError(message);
    } finally {
      setIsPending(false);
    }
  };

  return {
    mutate,
    isPending,
    error,
    clearError: () => setError(null),
  };
}
