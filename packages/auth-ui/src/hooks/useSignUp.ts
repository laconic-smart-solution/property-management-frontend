import { useState } from "react";
import { useNavigate } from "react-router-dom";
import type { SignUpRequest } from "../shared/services/auth.service";
import {
  getAuthErrorMessage,
  useAuthSignUpMutation,
} from "../shared/queries/auth.query";

export function useSignUp() {
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);
  const signUpMutation = useAuthSignUpMutation();

  const mutate = async (payload: SignUpRequest) => {
    setError(null);
    try {
      await signUpMutation.mutateAsync(payload);
      navigate(`/verify-otp?email=${encodeURIComponent(payload.loginEmail)}`);
    } catch (e: unknown) {
      setError(getAuthErrorMessage(e, "Sign up failed. Please try again."));
    }
  };

  return { mutate, isPending: signUpMutation.isPending, error, clearError: () => setError(null) };
}
