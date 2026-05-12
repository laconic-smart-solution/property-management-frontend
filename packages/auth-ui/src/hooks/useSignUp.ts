import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuthJoinPath } from "./useAuthJoinPath";
import type { SignUpRequest } from "../shared/services/auth.service";
import {
  getAuthErrorMessage,
  useAuthSignUpMutation,
} from "../shared/queries/auth.query";
import { useRouteOrganizationCode } from "./useRouteOrganizationCode";
import { orgScopedAuthSegment } from "../lib/auth-path";

export function useSignUp() {
  const navigate = useNavigate();
  const join = useAuthJoinPath();
  const [error, setError] = useState<string | null>(null);
  const routeOrgCode = useRouteOrganizationCode();
  const signUpMutation = useAuthSignUpMutation();

  const mutate = async (payload: SignUpRequest) => {
    setError(null);
    try {
      await signUpMutation.mutateAsync(payload);
      navigate(
        `${join(orgScopedAuthSegment(routeOrgCode, "verify-otp"))}?email=${encodeURIComponent(payload.loginEmail)}`,
      );
    } catch (e: unknown) {
      setError(getAuthErrorMessage(e, "Sign up failed. Please try again."));
    }
  };

  return {
    mutate,
    isPending: signUpMutation.isPending,
    error,
    clearError: () => setError(null),
  };
}
