import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { ModuleId } from "./module-ids";
import { ModuleId as M } from "./module-ids";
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

  useEffect(() => {
    let cancelled = false;
    fetchAllowedModules()
      .then((ids) => {
        if (!cancelled) setGatedAllowed(ids);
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
  }, []);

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
