import { useCallback, useMemo, useState } from "react";
import { showToast } from "@repo/ui";
import { FloorPlanViewer } from "../components/FloorPlanViewer";
import { buildAllDemoFloors } from "../mock/dummy-floor-data";
import type { BookingRequest } from "../types";

const FLOOR_TABS = [
  { id: "f1", label: "F1" },
  { id: "f2", label: "F2" },
  { id: "f3", label: "F3" },
] as const;

export function FloorPlanViewerPage() {
  const floors = useMemo(() => buildAllDemoFloors(), []);
  const [activeId, setActiveId] = useState(floors[0]?.id ?? "f1");
  const floor = floors.find((f) => f.id === activeId) ?? floors[0];

  const onBookUnit = useCallback((b: BookingRequest) => {
    showToast.success({
      title: "Booking request",
      description: `Unit ${b.unit_id} · ฿ ${b.total_price.toLocaleString()} · ${b.slots.length} slot(s)`,
    });
  }, []);

  if (!floor) {
    return null;
  }

  return (
    <div className="space-y-4">
      <div className="flex gap-2 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {FLOOR_TABS.map((t) => {
          const active = t.id === activeId;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveId(t.id)}
              className={
                active
                  ? "shrink-0 rounded-lg bg-stone-900 px-4 py-2 text-sm font-medium text-white"
                  : "shrink-0 rounded-lg border border-border bg-card px-4 py-2 text-sm font-medium text-muted-foreground hover:bg-muted"
              }
            >
              {t.label}
            </button>
          );
        })}
      </div>

      <FloorPlanViewer
        key={floor.id}
        layout={floor.layout}
        availabilityData={floor.availability}
        floorTitle={floor.floorTitle}
        floorSubtitle={floor.floorSubtitle}
        onBookUnit={onBookUnit}
      />
    </div>
  );
}
