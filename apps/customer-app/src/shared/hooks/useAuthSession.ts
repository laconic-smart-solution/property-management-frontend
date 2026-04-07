import { useMemo } from "react";
import { useLocation } from "react-router-dom";
import { readSessionFromCookies, type AuthSession } from "@repo/auth-shared";

export function useAuthSession(): AuthSession | null {
  const { pathname } = useLocation();
  return useMemo(() => readSessionFromCookies(), [pathname]);
}
