import { ALL_CUSTOMERS_VALUE } from "@workspace/shared/lib/workspace-customers.mock";
import { buildWorkspaceDateRange, type WorkspaceDateRange } from "@workspace/shared/lib/workspace-date-range";

export type WorkspaceFilters = {
  range: WorkspaceDateRange;
  /** {@link ALL_CUSTOMERS_VALUE} or a specific customer id. */
  customerId: string;
};

export function defaultWorkspaceFilters(): WorkspaceFilters {
  return { range: buildWorkspaceDateRange("monthly"), customerId: ALL_CUSTOMERS_VALUE };
}
