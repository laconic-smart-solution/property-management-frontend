import { useState } from "react";
import { ConfirmAlertModal, showToast } from "@repo/ui";
import WidgetPalette from "./canvas/WidgetPalette";
import DashboardCanvas from "./canvas/DashboardCanvas";
import { useDashboardLayout } from "./state/useDashboardLayout";

export const ROLES = ["Super Admin", "Reservationist", "Property Manager", "Finance", "Maintenance Tech"];

export default function DashboardBuilder() {
  const [role, setRole] = useState(ROLES[0]!);
  const [editMode, setEditMode] = useState(true);
  const [draggingItemType, setDraggingItemType] = useState<string | null>(null);
  const [removeAllOpen, setRemoveAllOpen] = useState(false);
  const { widgets, layout, addWidget, removeWidget, removeAll, updateLayout, setVariant, save, isDirty } =
    useDashboardLayout(role);

  return (
    <div className="flex h-full min-h-0 flex-col gap-4 text-foreground">
      <div className="flex items-center gap-3">
        <select
          value={role}
          onChange={(e) => setRole(e.target.value)}
          className="h-9 cursor-pointer rounded-lg border border-border bg-card px-3 text-[13px] text-foreground"
        >
          {ROLES.map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={() => setEditMode((m) => !m)}
          className="h-9 cursor-pointer rounded-lg border border-primary bg-primary px-3 text-[13px] text-primary-foreground hover:bg-primary/90"
        >
          {editMode ? "Preview as user" : "Back to editing"}
        </button>
        {editMode ? (
          <>
            <div className="ml-auto flex items-center gap-2">
              {isDirty ? <span className="text-[11px] text-muted-foreground">Unsaved changes</span> : null}
              <button
                type="button"
                onClick={() => setRemoveAllOpen(true)}
                disabled={widgets.length === 0}
                className="h-9 cursor-pointer rounded-lg border border-border bg-card px-3 text-[13px] text-foreground hover:border-destructive/30 hover:bg-destructive/10 hover:text-destructive disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:border-border disabled:hover:bg-card disabled:hover:text-foreground"
              >
                Remove all
              </button>
              <button
                type="button"
                onClick={() => {
                  save();
                  showToast.success({ title: "Layout saved", description: `Saved for ${role}.` });
                }}
                disabled={!isDirty}
                className="h-9 cursor-pointer rounded-lg border border-border bg-foreground px-3 text-[13px] text-background hover:bg-foreground/90 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Save layout
              </button>
            </div>
            <ConfirmAlertModal
              open={removeAllOpen}
              onOpenChange={setRemoveAllOpen}
              title="Remove all widgets?"
              description={`This clears every widget from the ${role} layout. It isn't saved until you click Save layout.`}
              confirmLabel="Remove all"
              destructive
              onConfirm={() => {
                removeAll();
                showToast.success({ title: "All widgets removed", description: "Click Save layout to keep this." });
              }}
            />
          </>
        ) : null}
      </div>
      {/* Preview mode drops the palette entirely rather than reserving its
          space — the canvas is capped to a comfortable fixed width and
          centered in the freed-up room, like a real end-user dashboard,
          instead of stretching wall-to-wall or sitting flush left. */}
      <div className={`flex min-h-0 flex-1 gap-4 ${editMode ? "" : "justify-center"}`}>
        {editMode && <WidgetPalette onItemDragStart={setDraggingItemType} />}
        <div className={editMode ? "contents" : "w-full max-w-[1100px]"}>
          <DashboardCanvas
            widgets={widgets}
            layout={layout}
            editMode={editMode}
            draggingItemType={draggingItemType}
            onDropNewItem={(itemType, pos) => addWidget(itemType, pos)}
            onRemoveWidget={removeWidget}
            onSetVariant={setVariant}
            onLayoutChange={updateLayout}
          />
        </div>
      </div>
    </div>
  );
}
