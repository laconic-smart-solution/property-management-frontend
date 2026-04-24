import {
  createContext,
  useCallback,
  useContext,
  useLayoutEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";

export type ThemePreference = "light" | "dark" | "system";

function readStored(storageKey: string): ThemePreference | null {
  try {
    const v = localStorage.getItem(storageKey);
    if (v === "light" || v === "dark" || v === "system") return v;
  } catch {
    /* ignore */
  }
  return null;
}

function subscribeSystemDark(cb: () => void) {
  const mq = window.matchMedia("(prefers-color-scheme: dark)");
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
}

function getSystemDarkSnapshot() {
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
}

function resolveEffective(
  pref: ThemePreference,
  systemIsDark: boolean,
): "light" | "dark" {
  if (pref === "system") return systemIsDark ? "dark" : "light";
  return pref;
}

function applyDomTheme(effective: "light" | "dark") {
  const root = document.documentElement;
  root.classList.toggle("dark", effective === "dark");
  root.style.colorScheme = effective === "dark" ? "dark" : "light";
}

export type AppThemeContextValue = {
  preference: ThemePreference;
  effective: "light" | "dark";
  setPreference: (next: ThemePreference) => void;
};

const AppThemeContext = createContext<AppThemeContextValue | null>(null);

export type AppThemeProviderProps = {
  children: ReactNode;
  /** localStorage key for persisting light | dark | system */
  storageKey: string;
};

export function AppThemeProvider({
  children,
  storageKey,
}: AppThemeProviderProps) {
  const [preference, setPreferenceState] = useState<ThemePreference>(
    () => readStored(storageKey) ?? "system",
  );

  const systemIsDark = useSyncExternalStore(
    subscribeSystemDark,
    getSystemDarkSnapshot,
    () => false,
  );

  const effective = useMemo(
    () => resolveEffective(preference, systemIsDark),
    [preference, systemIsDark],
  );

  const setPreference = useCallback(
    (next: ThemePreference) => {
      setPreferenceState(next);
      try {
        localStorage.setItem(storageKey, next);
      } catch {
        /* ignore */
      }
    },
    [storageKey],
  );

  useLayoutEffect(() => {
    applyDomTheme(effective);
  }, [effective]);

  const value = useMemo(
    () => ({ preference, effective, setPreference }),
    [preference, effective, setPreference],
  );

  return (
    <AppThemeContext.Provider value={value}>
      {children}
    </AppThemeContext.Provider>
  );
}

export function useAppTheme(): AppThemeContextValue {
  const ctx = useContext(AppThemeContext);
  if (!ctx) {
    throw new Error("useAppTheme must be used within AppThemeProvider");
  }
  return ctx;
}
