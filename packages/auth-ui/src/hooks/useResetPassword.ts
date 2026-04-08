import { useNavigate, useSearchParams } from "react-router-dom";
import { getAccessToken } from "@repo/auth-shared";
import {
  getAuthErrorMessage,
  useAuthResetPasswordMutation,
} from "../shared/queries/auth.query";
import { useAuthStore } from "../store/auth.store";

export function useResetPassword() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const logout = useAuthStore((s) => s.logout);
  const resetMutation = useAuthResetPasswordMutation();

  const accessToken = searchParams.get("token") || getAccessToken() || "";
  const email = searchParams.get("email") || "";
  const submit = async (newPassword: string) => {
    try {
      await resetMutation.mutateAsync({
        payload: { newPassword },
        accessToken,
      });
      logout();
      navigate("/login");
    } catch (e: unknown) {
      throw new Error(getAuthErrorMessage(e, "Password reset failed. Please try again."));
    }
  };

  return {
    email,
    accessToken,
    submit,
    isPending: resetMutation.isPending,
  };
}
