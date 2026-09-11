import { useState } from "react";
import WidgetPalette from "./canvas/WidgetPalette";
import DashboardCanvas from "./canvas/DashboardCanvas";
import { useDashboardLayout } from "./state/useDashboardLayout";
import "./dashboard-builder.css";

const ROLES = ["Super Admin", "Reservationist", "Property Manager", "Finance", "Maintenance Tech"];

export default function DashboardBuilder() {
  const [role, setRole] = useState(ROLES[0]);
  const [editMode, setEditMode] = useState(true);
  const [draggingItemType, setDraggingItemType] = useState(null);
  const { widgets, layout, addWidget, removeWidget, updateLayout, setVariant } = useDashboardLayout(role);

  return (
    <div className="dashboard-builder">
      <div className="builder-toolbar">
        <select value={role} onChange={(e) => setRole(e.target.value)}>
          {ROLES.map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </select>
        <button onClick={() => setEditMode((m) => !m)}>{editMode ? "Preview as user" : "Back to editing"}</button>
      </div>
      <div className={`builder-body${editMode ? "" : " builder-body-preview"}`}>
        {editMode && <WidgetPalette onItemDragStart={setDraggingItemType} />}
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
  );
}
