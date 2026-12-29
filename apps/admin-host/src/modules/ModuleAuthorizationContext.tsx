import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { usePermissionAuthorization } from "@repo/admin-access";
import { ADMIN_ORGANIZATION_SELECTION_CHANGED } from "@repo/auth-shared";
import { useAuthStore } from "@repo/auth-ui";
import type { ModuleId } from "./module-ids";
import { ModuleId as M } from "./module-ids";
import { fetchAllowedModules } from "./fetch-allowed-modules";
import { inferModuleIdsFromPermissionCodes } from "./infer-module-ids-from-permission-codes";

type ModuleAuthorizationValue = {
  /** Always includes `core` plus any modules returned from authorization. */
  allowedModules: ReadonlySet<string>;
  isLoading: boolean;
  error: Error | null;
};

const ModuleAuthorizationContext =
  createContext<ModuleAuthorizationValue | null>(null);

export function ModuleAuthorizationProvider({
  children,
}: {
  children: ReactNode;
}) {
  const { isFullAccess, permissionsReady, effectivePermissionCodes } =
    usePermissionAuthorization();

  const [orgModuleIds, setOrgModuleIds] = useState<ModuleId[] | null>(null);
  const [orgFetchError, setOrgFetchError] = useState<Error | null>(null);
  const [orgEpoch, setOrgEpoch] = useState(0);
  const authRevision = useAuthStore(
    (s) => `${s.isAuthenticated}:${s.user?.id ?? ""}:${s.user?.role ?? ""}`,
  );
  const sessionRole = useAuthStore((s) => s.user?.role ?? null);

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
    setOrgFetchError(null);
    setOrgModuleIds(null);

    fetchAllowedModules()
      .then((ids) => {
        if (cancelled) return;
        setOrgModuleIds(ids);
      })
      .catch((e: unknown) => {
        if (!cancelled) {
          setOrgFetchError(e instanceof Error ? e : new Error(String(e)));
          setOrgModuleIds([]);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [orgEpoch, authRevision]);

  const loadingPermissionsForNav = useMemo(() => {
    if (sessionRole === "admin") return false;
    if (isFullAccess) return false;
    return !permissionsReady;
  }, [isFullAccess, permissionsReady, sessionRole]);

  const allowedModules = useMemo(() => {
    const set = new Set<string>([M.Core]);
    if (orgModuleIds === null || loadingPermissionsForNav) {
      return set;
    }

    const platformAdmin = sessionRole === "admin";

    let modules: ModuleId[] = [...orgModuleIds];
    if (platformAdmin) {
      modules = [...new Set([...modules, M.Organizations])];
    } else if (!isFullAccess) {
      const fromCodes = inferModuleIdsFromPermissionCodes(
        effectivePermissionCodes,
      );
      modules = modules.filter((id) => fromCodes.has(id));
    }

    // Reports follows the granted codes even for full access, because the API checks them.
    // While codes load it stays routable, so a deep link is not redirected away.
    if (
      orgModuleIds.includes(M.Billing) &&
      (!permissionsReady ||
        inferModuleIdsFromPermissionCodes(effectivePermissionCodes).has(M.Reports))
    ) {
      modules.push(M.Reports);
    }

    for (const id of modules) set.add(id);
    return set;
  }, [
    effectivePermissionCodes,
    isFullAccess,
    loadingPermissionsForNav,
    orgModuleIds,
    permissionsReady,
    sessionRole,
  ]);
  const isLoading = useMemo(() => {
    if (orgModuleIds === null && orgFetchError === null) return true;
    if (loadingPermissionsForNav) return true;
    return false;
  }, [loadingPermissionsForNav, orgFetchError, orgModuleIds]);

  const value = useMemo<ModuleAuthorizationValue>(
    () => ({
      allowedModules,
      isLoading,
      error: orgFetchError,
    }),
    [allowedModules, isLoading, orgFetchError],
  );

  return (
    <ModuleAuthorizationContext.Provider value={value}>
      {children}
    </ModuleAuthorizationContext.Provider>
  );
}

export function useModuleAuthorization(): ModuleAuthorizationValue {
  const ctx = useContext(ModuleAuthorizationContext);
  if (!ctx) {
    throw new Error(
      "useModuleAuthorization must be used within ModuleAuthorizationProvider",
    );
  }
  return ctx;
}
