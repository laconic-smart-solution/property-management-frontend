import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { authService } from "../shared/services/auth.service";
import {
  getAuthErrorMessage,
  useAuthSignInMutation,
} from "../shared/queries/auth.query";
import { resolvePostLoginRedirect } from "../lib/redirect";
import { useAuthStore } from "../store/auth.store";

export function useLogin() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const login = useAuthStore((s) => s.login);
  const [error, setError] = useState<string | null>(null);
  const signInMutation = useAuthSignInMutation();
  const returnUrl = searchParams.get("returnUrl");

  const mutate = async (credentials: {
    identifier: string;
    password: string;
  }) => {
    setError(null);
    try {
      const res = await signInMutation.mutateAsync({
        identifier: credentials.identifier,
        password: credentials.password,
      });
      if (!res.otpVerified) {
        navigate(`/verify-otp?email=${encodeURIComponent(res.email)}`);
        return;
      }

      const accessToken = res.token.access_token;
      const refreshToken = res.token.refresh_token;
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

      const me = await authService.getMe(String(res.userId));
      login({
        accessToken,
        refreshToken,
        user: {
          id: String(res.userId),
          email: String(me.email),
          name: String(me.firstName + " " + me.lastName),
          role:
            String(me.roleName).toLowerCase() === "admin"
              ? "admin"
              : "customer",
        },
      });

      navigate(
        resolvePostLoginRedirect(
          {
            id: String(res.userId),
            email: res.email,
            name: res.email,
            role: "customer",
          },
          returnUrl,
        ),
      );
      return;
    } catch (e: unknown) {
      setError(getAuthErrorMessage(e, "Sign in failed. Please try again."));
    }
  };

  return {
    mutate,
    isPending: signInMutation.isPending,
    error,
    clearError: () => setError(null),
  };
}
