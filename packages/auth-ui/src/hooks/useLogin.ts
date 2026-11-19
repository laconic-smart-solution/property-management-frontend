import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useAuthJoinPath } from "./useAuthJoinPath";
import {
  getAuthErrorMessage,
  useAuthSignInMutation,
} from "../shared/queries/auth.query";
import { applyAuthRedirect, resolvePostLoginRedirect } from "../lib/redirect";
import { orgScopedAuthSegment } from "../lib/auth-path";
import { useAuthStore } from "../store/auth.store";
import {
  AccountNotRegisteredError,
  loadAuthUserAfterSignIn,
} from "../lib/load-auth-user";
import { useRouteOrganizationCode } from "./useRouteOrganizationCode";

export function useLogin() {
  const navigate = useNavigate();
  const join = useAuthJoinPath();
  const routeOrgCode = useRouteOrganizationCode();
  const [searchParams] = useSearchParams();
  const login = useAuthStore((s) => s.login);
  const [error, setError] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);
  const signInMutation = useAuthSignInMutation();
  const returnUrl = searchParams.get("returnUrl");

  const mutate = async (credentials: {
    identifier: string;
    password: string;
  }) => {
    setError(null);
    setIsBusy(true);
    try {
      const res = await signInMutation.mutateAsync({
        identifier: credentials.identifier,
        password: credentials.password,
      });
      if (!res.otpVerified) {
        const qs = new URLSearchParams();
        qs.set("email", res.email);
        if (returnUrl) qs.set("returnUrl", returnUrl);
        navigate(
          `${join(orgScopedAuthSegment(routeOrgCode, "verify-otp"))}?${qs.toString()}`,
        );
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

      const finalUser = await loadAuthUserAfterSignIn(res.userId, res.email);
      login({
        accessToken,
        refreshToken,
        user: finalUser,
      });

      applyAuthRedirect(
        resolvePostLoginRedirect(finalUser, returnUrl, {
          orgCode: routeOrgCode,
        }),
        navigate,
      );
      return;
    } catch (e: unknown) {
      setError(
        e instanceof AccountNotRegisteredError
          ? e.message
          : getAuthErrorMessage(e, "Sign in failed. Please try again."),
      );
    } finally {
      setIsBusy(false);
    }
  };

  return {
    mutate,
    isPending: isBusy,
    error,
    clearError: () => setError(null),
  };
}
