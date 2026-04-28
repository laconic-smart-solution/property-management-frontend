import { useMemo } from "react";
import { useAuthUiConfig } from "../context/AuthUiConfigContext";
import { joinAuthPath } from "../lib/auth-path";

/** Builds auth URLs like `/login` or `/acme/login` when nested under an org route. */
export function useAuthJoinPath(): (path: string) => string {
  const { authRoutePrefix } = useAuthUiConfig();
  const prefix = authRoutePrefix ?? "";
  return useMemo(() => (path: string) => joinAuthPath(prefix, path), [prefix]);
}
