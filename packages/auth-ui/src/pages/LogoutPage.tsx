import { useEffect } from "react";
import { Link } from "react-router-dom";
import { useAuthStore } from "../store/auth.store";

export function LogoutPage() {
  const logout = useAuthStore((s) => s.logout);

  useEffect(() => {
    logout();
  }, [logout]);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-4">
      <p className="mb-4 text-sm text-muted-foreground">You are signed out.</p>
      <Link
        to="/login"
        className="text-sm font-medium text-primary underline underline-offset-2"
      >
        Sign in again
      </Link>
    </div>
  );
}
