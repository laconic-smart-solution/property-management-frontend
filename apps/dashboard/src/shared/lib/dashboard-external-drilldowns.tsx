import { createContext, useContext, type ReactNode } from "react";
import type { DashboardSectionId } from "@dashboard/shared/lib/dashboard-sections";

type DashboardDrillDownMap = Partial<Record<DashboardSectionId, () => void>>;

const DashboardExternalDrillDownsContext = createContext<DashboardDrillDownMap>({});

/**
 * Lets a host app (e.g. admin-host) register a drill-down opener for a
 * domain whose real list page lives outside this package — billing, for
 * instance, is embedded directly in admin-host rather than its own
 * workspace, so dashboard can't import it without a circular dependency.
 * Sections dashboard owns directly (booking/rental/contract/service) don't
 * need this — they wire their dialogs straight into DashboardOverviewPage.
 */
export function DashboardExternalDrillDownsProvider({
  drillDowns,
  children,
}: {
  drillDowns: DashboardDrillDownMap;
  children: ReactNode;
}) {
  return (
    <DashboardExternalDrillDownsContext.Provider value={drillDowns}>
      {children}
    </DashboardExternalDrillDownsContext.Provider>
  );
}

/** Undefined when the host hasn't registered an opener for this section (including standalone dev). */
export function useDashboardExternalDrillDown(
  sectionId: DashboardSectionId,
): (() => void) | undefined {
  const map = useContext(DashboardExternalDrillDownsContext);
  return map[sectionId];
}
