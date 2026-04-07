import type { ModuleId } from "./module-ids";
import { ALL_GATED_MODULE_IDS } from "./module-ids";

/**
 * Replace with a real API call that returns which feature modules the current
 * user or tenant may access. Shape should match `ModuleId` values (gated only;
 * `core` is always allowed in the host).
 */
export async function fetchAllowedModules(): Promise<ModuleId[]> {
  await new Promise((r) => setTimeout(r, 350));

  // DUMMY: edit this list to test gating (e.g. remove M.PropertyManagement).
  const deniedForDemo: ModuleId[] = [];
  return ALL_GATED_MODULE_IDS.filter((id) => !deniedForDemo.includes(id));
}
