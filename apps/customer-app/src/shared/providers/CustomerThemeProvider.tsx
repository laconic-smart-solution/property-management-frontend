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

export type CustomerThemePreference = "light" | "dark" | "system";

const STORAGE_KEY = "customer-app-theme";

function readStored(): CustomerThemePreference | null {
  try {
    const v = localStorage.getItem(STORAGE_KEY);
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
  pref: CustomerThemePreference,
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

type CustomerThemeContextValue = {
  preference: CustomerThemePreference;
  /** Resolved light/dark after applying system preference when needed. */
  effective: "light" | "dark";
  setPreference: (next: CustomerThemePreference) => void;
};

const CustomerThemeContext = createContext<CustomerThemeContextValue | null>(
  null,
);

export function CustomerThemeProvider({ children }: { children: ReactNode }) {
  const [preference, setPreferenceState] = useState<CustomerThemePreference>(
    () => readStored() ?? "system",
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

  const setPreference = useCallback((next: CustomerThemePreference) => {
    setPreferenceState(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      /* ignore */
    }
  }, []);

  useLayoutEffect(() => {
    applyDomTheme(effective);
  }, [effective]);

  const value = useMemo(
    () => ({ preference, effective, setPreference }),
    [preference, effective, setPreference],
  );

  return (
    <CustomerThemeContext.Provider value={value}>
      {children}
    </CustomerThemeContext.Provider>
  );
}

export function useCustomerTheme(): CustomerThemeContextValue {
  const ctx = useContext(CustomerThemeContext);
  if (!ctx) {
    throw new Error("useCustomerTheme must be used within CustomerThemeProvider");
  }
  return ctx;
}
