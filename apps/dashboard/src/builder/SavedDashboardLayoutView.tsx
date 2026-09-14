import DashboardCanvas from "./canvas/DashboardCanvas";
import { loadSavedDashboardLayout } from "./state/useDashboardLayout";

// Read-only render of whatever a role's dashboard builder layout was last
// saved as — reuses the exact same canvas/widget rendering the builder's
// own "Preview as user" mode uses, just fed straight from localStorage
// instead of live editor state, and with every editing callback a no-op
// since `editMode={false}` already disables drag/drop/resize/remove.
const noop = () => {};

export function hasSavedDashboardLayout(role: string): boolean {
  return loadSavedDashboardLayout(role).widgets.length > 0;
}

export function SavedDashboardLayoutView({ role }: { role: string }) {
  const { widgets, layout } = loadSavedDashboardLayout(role);

  return (
    <DashboardCanvas
      widgets={widgets}
      layout={layout}
      editMode={false}
      draggingItemType={null}
      onDropNewItem={noop}
      onRemoveWidget={noop}
      onSetVariant={noop}
      onLayoutChange={noop}
    />
  );
}
