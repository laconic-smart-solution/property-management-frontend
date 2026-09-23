import { createContext, useContext, type ReactNode } from "react";
import type { WorkspaceSectionId } from "@workspace/shared/lib/workspace-sections";

type WorkspaceDrillDownMap = Partial<Record<WorkspaceSectionId, () => void>>;

const WorkspaceExternalDrillDownsContext = createContext<WorkspaceDrillDownMap>({});

/**
 * Lets a host app (e.g. admin-host) register a drill-down opener for a
 * domain whose real list page lives outside this package — billing, for
 * instance, is embedded directly in admin-host rather than its own
 * workspace, so dashboard can't import it without a circular dependency.
 * Sections dashboard owns directly (booking/rental/contract/service) don't
 * need this — they wire their dialogs straight into WorkspaceOverviewPage.
 */
export function WorkspaceExternalDrillDownsProvider({
  drillDowns,
  children,
}: {
  drillDowns: WorkspaceDrillDownMap;
  children: ReactNode;
}) {
  return (
    <WorkspaceExternalDrillDownsContext.Provider value={drillDowns}>
      {children}
    </WorkspaceExternalDrillDownsContext.Provider>
  );
}

/** Undefined when the host hasn't registered an opener for this section (including standalone dev). */
export function useWorkspaceExternalDrillDown(
  sectionId: WorkspaceSectionId,
): (() => void) | undefined {
  const map = useContext(WorkspaceExternalDrillDownsContext);
  return map[sectionId];
}
