import { useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { authService } from "../lib/auth.service";
import { getAccessToken } from "@repo/auth-shared";
import { useAuthStore } from "../store/auth.store";

export function useResetPassword() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const logout = useAuthStore((s) => s.logout);

  const accessToken = searchParams.get("token") || getAccessToken() || "";
  const email = searchParams.get("email") || "";

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, setIsPending] = useState(false);

  const canSubmit = useMemo(
    () =>
      Boolean(accessToken) &&
      newPassword.length >= 8 &&
      newPassword === confirmPassword,
    [accessToken, confirmPassword, newPassword],
  );

  const submit = async () => {
    if (!canSubmit) return;
    setIsPending(true);
    setError(null);
    try {
      await authService.resetPassword({ newPassword }, accessToken);
      logout();
      navigate("/login");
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
            : "Password reset failed. Please try again.";
      setError(message);
    } finally {
      setIsPending(false);
    }
  };

  return {
    email,
    accessToken,
    newPassword,
    confirmPassword,
    setNewPassword,
    setConfirmPassword,
    canSubmit,
    submit,
    isPending,
    error,
  };
}

