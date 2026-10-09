import WorkspaceCanvas from "./canvas/WorkspaceCanvas";
import { useWorkspaceLayout, loadSavedWorkspaceLayout } from "./state/useWorkspaceLayout";
import { Skeleton } from "@repo/ui";

const noop = () => {};

export function hasSavedWorkspaceLayout(role: string): boolean {
  return loadSavedWorkspaceLayout(role).widgets.length > 0;
}

export function SavedWorkspaceLayoutView({
  role,
  roleId,
}: {
  role: string;
  roleId?: number | null;
}) {
  const { widgets, layout, isLoading } = useWorkspaceLayout(role, roleId);

  if (isLoading) {
    return (
      <div className="flex flex-col gap-4">
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    );
  }

  return (
    <WorkspaceCanvas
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
