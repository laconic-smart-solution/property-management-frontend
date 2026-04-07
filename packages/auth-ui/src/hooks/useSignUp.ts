import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { authService, type SignUpRequest } from "../lib/auth.service";

export function useSignUp() {
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);
  const [isPending, setIsPending] = useState(false);

  const mutate = async (payload: SignUpRequest) => {
    setIsPending(true);
    setError(null);
    try {
      await authService.signUp(payload);
      navigate(`/verify-otp?email=${encodeURIComponent(payload.loginEmail)}`);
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
            : "Sign up failed. Please try again.";
      setError(message);
    } finally {
      setIsPending(false);
    }
  };

  return { mutate, isPending, error, clearError: () => setError(null) };
}

