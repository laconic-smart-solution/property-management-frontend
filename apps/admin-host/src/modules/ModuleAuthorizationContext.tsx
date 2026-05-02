import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { readSessionFromCookies } from "@repo/auth-shared";
import type { ModuleId } from "./module-ids";
import { ModuleId as M } from "./module-ids";
import { ADMIN_ORGANIZATION_SELECTION_CHANGED } from "./admin-org-events";
import { fetchAllowedModules } from "./fetch-allowed-modules";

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
  const [gatedAllowed, setGatedAllowed] = useState<ModuleId[] | null>(null);
  const [error, setError] = useState<Error | null>(null);
  const [orgEpoch, setOrgEpoch] = useState(0);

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
    setError(null);

    fetchAllowedModules()
      .then((ids) => {
        if (cancelled) return;
        const session = readSessionFromCookies();
        const merged =
          session?.user?.role === "admin"
            ? [...new Set([...ids, M.Organizations])]
            : ids;
        setGatedAllowed(merged);
      })
      .catch((e: unknown) => {
        if (!cancelled) {
          setError(e instanceof Error ? e : new Error(String(e)));
          setGatedAllowed([]);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [orgEpoch]);

  const allowedModules = useMemo(() => {
    const set = new Set<string>([M.Core]);
    if (gatedAllowed) {
      for (const id of gatedAllowed) set.add(id);
    }
    return set;
  }, [gatedAllowed]);

  const value = useMemo<ModuleAuthorizationValue>(
    () => ({
      allowedModules,
      isLoading: gatedAllowed === null && error === null,
      error,
    }),
    [allowedModules, gatedAllowed, error],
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
