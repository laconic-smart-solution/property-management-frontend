import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  ADMIN_ORGANIZATION_SELECTION_CHANGED,
  readSessionFromCookies,
} from "@repo/auth-shared";
import { useAuthStore } from "@repo/auth-ui";

import { fetchEffectivePermissionCodes } from "./lily-me-permissions-client";

type PermissionAuthorizationValue = {
  /** When true (platform admin session), {@link #hasPermission} is always true. */
  isFullAccess: boolean;
  /**
   * When false, effective permission codes are not yet loaded (ignore for sidebar filter).
   * True after fetch settles for non-admin, or immediately for {@link #isFullAccess}.
   */
  permissionsReady: boolean;
  /** Granted codes after load; ignore for {@link #isFullAccess} navigation. Empty set if none. */
  effectivePermissionCodes: ReadonlySet<string>;
  hasPermission: (code: string) => boolean;
  /**
   * True only when {@link #effectivePermissionCodes} contains the code.
   * Does not treat platform {@link #isFullAccess} as a grant (use for opt-in actions).
   */
  hasAssignedPermission: (code: string) => boolean;
  hasEveryPermission: (codes: readonly string[]) => boolean;
  hasSomePermission: (codes: readonly string[]) => boolean;
  isLoading: boolean;
  error: Error | null;
};

const PermissionAuthorizationContext =
  createContext<PermissionAuthorizationValue | null>(null);

export function PermissionAuthorizationProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [isFullAccess, setIsFullAccess] = useState(false);
  const [permissionsReady, setPermissionsReady] = useState(false);
  const [permissionCodes, setPermissionCodes] = useState<ReadonlySet<string>>(
    () => new Set(),
  );
  const [error, setError] = useState<Error | null>(null);
  const [orgEpoch, setOrgEpoch] = useState(0);
  // Re-resolve permissions after SPA login/logout (providers stay mounted across /login → /home).
  const authRevision = useAuthStore(
    (s) => `${s.isAuthenticated}:${s.user?.id ?? ""}:${s.user?.role ?? ""}`,
  );

  useEffect(() => {
    const onOrgChanged = () => setOrgEpoch((e) => e + 1);
    window.addEventListener(ADMIN_ORGANIZATION_SELECTION_CHANGED, onOrgChanged);
    return () =>
      window.removeEventListener(
        ADMIN_ORGANIZATION_SELECTION_CHANGED,
        onOrgChanged,
      );
  }, []);

  useEffect(() => {
    let cancelled = false;

    const session = readSessionFromCookies();
    if (!session?.accessToken || !session.user) {
      setIsFullAccess(false);
      setPermissionsReady(true);
      setPermissionCodes(new Set());
      setError(null);
      return undefined;
    }

    const fullAccess = session.user.role === "admin";
    setIsFullAccess(fullAccess);
    setPermissionsReady(false);
    setError(null);
    setPermissionCodes(new Set());

    void (async () => {
      try {
        const codes = await fetchEffectivePermissionCodes();
        if (cancelled) return;
        setPermissionCodes(new Set(codes));
        setPermissionsReady(true);
      } catch (e: unknown) {
        if (cancelled) return;
        setError(e instanceof Error ? e : new Error(String(e)));
        setPermissionCodes(new Set());
        setPermissionsReady(true);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [orgEpoch, authRevision]);

  const hasPermission = useCallback(
    (code: string) => {
      if (isFullAccess) return true;
      if (!permissionsReady) return false;
      return permissionCodes.has(code);
    },
    [isFullAccess, permissionCodes, permissionsReady],
  );

  const hasAssignedPermission = useCallback(
    (code: string) => {
      if (!permissionsReady) return false;
      return permissionCodes.has(code);
    },
    [permissionCodes, permissionsReady],
  );

  const hasEveryPermission = useCallback(
    (codes: readonly string[]) => {
      if (isFullAccess) return true;
      if (!permissionsReady) return false;
      return codes.every((c) => permissionCodes.has(c));
    },
    [isFullAccess, permissionCodes, permissionsReady],
  );

  const hasSomePermission = useCallback(
    (codes: readonly string[]) => {
      if (isFullAccess) return true;
      if (!permissionsReady) return false;
      return codes.some((c) => permissionCodes.has(c));
    },
    [isFullAccess, permissionCodes, permissionsReady],
  );

  const isLoading = useMemo(() => {
    if (isFullAccess) return false;
    return !permissionsReady && error === null;
  }, [error, isFullAccess, permissionsReady]);

  const value = useMemo<PermissionAuthorizationValue>(
    () => ({
      isFullAccess,
      permissionsReady,
      effectivePermissionCodes: permissionCodes,
      hasPermission,
      hasAssignedPermission,
      hasEveryPermission,
      hasSomePermission,
      isLoading,
      error,
    }),
    [
      error,
      hasAssignedPermission,
      hasEveryPermission,
      hasPermission,
      hasSomePermission,
      isFullAccess,
      isLoading,
      permissionCodes,
      permissionsReady,
    ],
  );

  return (
    <PermissionAuthorizationContext.Provider value={value}>
      {children}
    </PermissionAuthorizationContext.Provider>
  );
}

export function usePermissionAuthorization(): PermissionAuthorizationValue {
  const ctx = useContext(PermissionAuthorizationContext);
  if (!ctx) {
    throw new Error(
      "usePermissionAuthorization must be used within PermissionAuthorizationProvider",
    );
  }
  return ctx;
}

/** Renders children only when the user has the permission (hidden otherwise). */
export function RequirePermission({
  code,
  children,
}: {
  code: string;
  children: ReactNode;
}) {
  const { hasPermission, isLoading } = usePermissionAuthorization();
  if (isLoading || !hasPermission(code)) return null;
  return <>{children}</>;
}

/** Renders children when the user has at least one of the permissions (hidden otherwise). */
export function RequireAnyPermission({
  codes,
  children,
}: {
  codes: readonly string[];
  children: ReactNode;
}) {
  const { hasSomePermission, isLoading } = usePermissionAuthorization();
  if (isLoading || !hasSomePermission(codes)) return null;
  return <>{children}</>;
}
