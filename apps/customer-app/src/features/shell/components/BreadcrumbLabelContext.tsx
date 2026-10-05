import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { useLocation } from "react-router-dom";

type BreadcrumbLabelContextValue = {
  currentLabel: string | null;
  setCurrentLabel: (label: string | null) => void;
};

const BreadcrumbLabelContext = createContext<BreadcrumbLabelContextValue>({
  currentLabel: null,
  setCurrentLabel: () => {},
});

export function BreadcrumbLabelProvider({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  const [currentLabel, setCurrentLabel] = useState<string | null>(null);

  useEffect(() => {
    setCurrentLabel(null);
  }, [pathname]);

  const value = useMemo(
    () => ({ currentLabel, setCurrentLabel }),
    [currentLabel],
  );

  return (
    <BreadcrumbLabelContext.Provider value={value}>
      {children}
    </BreadcrumbLabelContext.Provider>
  );
}

/** Sets the last breadcrumb label for the current page (clears on unmount). */
export function useBreadcrumbCurrentLabel(label: string | null | undefined) {
  const { setCurrentLabel } = useContext(BreadcrumbLabelContext);
  useEffect(() => {
    const next = label?.trim() || null;
    setCurrentLabel(next);
    return () => setCurrentLabel(null);
  }, [label, setCurrentLabel]);
}

export function useBreadcrumbCurrentLabelValue(): string | null {
  return useContext(BreadcrumbLabelContext).currentLabel;
}
