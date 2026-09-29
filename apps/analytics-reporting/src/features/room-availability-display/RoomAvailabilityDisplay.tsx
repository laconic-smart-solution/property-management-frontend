import { useEffect, useMemo, useState } from "react";
import { Box, LayoutGrid, Square } from "lucide-react";
import { cn } from "@repo/ui";
import { AVAILABILITY_PLAN_STYLES } from "../room-availability-floor-plan/availability-plan-styles";
import { parseFloorLayout } from "../room-availability-floor-plan/lib/parse-floor-layout";
import {
  BuildingHierarchyCombobox,
  FloorHierarchyCombobox,
  ProjectHierarchyCombobox,
  type HierarchyOption,
} from "./HierarchySearchCombobox";
import { FloorPlanCanvas } from "./FloorPlanCanvas";
import { FloorPlanIsoCanvas } from "./FloorPlanIsoCanvas";
import { roomsFromFloorLayout, type FloorPlanRoom } from "./floor-plan-rooms";
import { RoomAvailabilityDrawer } from "./RoomAvailabilityDrawer";
import { RoomMonthCalendar } from "./RoomMonthCalendar";
import {
  FLOOR_PLAN_STATUS_ORDER,
  daysInMonth,
  toIsoDate,
} from "./room-availability-display.utils";
import {
  usePrtyBuildingsInfiniteSearch,
  usePrtyFloorLayout,
  usePrtyFloorsInfiniteSearch,
  usePrtyProjectsInfiniteSearch,
} from "./use-prty-hierarchy";

type Props = {
  className?: string;
  height?: number;
  /** When set, room clicks call this instead of opening the staff drawer. */
  onSelectRoom?: (room: FloorPlanRoom) => void;
  defaultPlanView?: "2d" | "3d";
  showCalendar?: boolean;
};

export function RoomAvailabilityDisplay({
  className,
  height,
  onSelectRoom,
  defaultPlanView = "2d",
  showCalendar = true,
}: Props) {
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth());
  const [selectedDay, setSelectedDay] = useState(now.getDate());
  const date = toIsoDate(year, month, selectedDay);
  const [project, setProject] = useState<HierarchyOption | null>(null);
  const [building, setBuilding] = useState<HierarchyOption | null>(null);
  const [floor, setFloor] = useState<HierarchyOption | null>(null);
  const [selected, setSelected] = useState<FloorPlanRoom | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [planView, setPlanView] = useState<"2d" | "3d">(defaultPlanView);

  const projectsQuery = usePrtyProjectsInfiniteSearch("", true);
  const buildingsQuery = usePrtyBuildingsInfiniteSearch(project?.id ?? null, "", Boolean(project));
  const floorsQuery = usePrtyFloorsInfiniteSearch(building?.id ?? null, "", Boolean(building));

  useEffect(() => {
    if (project) return;
    const row = projectsQuery.data?.pages[0]?.data[0];
    if (row?.id == null) return;
    setProject({ id: row.id, label: row.name?.trim() || `Project #${row.id}` });
  }, [project, projectsQuery.data]);

  useEffect(() => {
    if (!project || building) return;
    const row = buildingsQuery.data?.pages[0]?.data[0];
    if (row?.id == null) return;
    setBuilding({
      id: row.id,
      label: row.name?.trim() || row.code?.trim() || `Building #${row.id}`,
    });
  }, [project, building, buildingsQuery.data]);

  useEffect(() => {
    if (!building || floor) return;
    const row = floorsQuery.data?.pages[0]?.data[0];
    if (row?.id == null) return;
    setFloor({
      id: row.id,
      label:
        row.displayName?.trim() ||
        (row.floorNumber != null ? `Floor ${row.floorNumber}` : `Floor #${row.id}`),
    });
  }, [building, floor, floorsQuery.data]);

  const floorQuery = usePrtyFloorLayout(floor?.id ?? null);
  const layout = useMemo(
    () => parseFloorLayout(floorQuery.data?.layout),
    [floorQuery.data?.layout],
  );
  const rooms = useMemo(() => (layout ? roomsFromFloorLayout(layout) : []), [layout]);

  function selectRoom(room: FloorPlanRoom) {
    setSelected(room);
    if (onSelectRoom) {
      onSelectRoom(room);
      return;
    }
    setDrawerOpen(true);
  }

  return (
    <div className={cn("flex h-full min-h-0 flex-col gap-3 overflow-hidden", className)}>
      <div className="flex justify-between">
      <div className="flex shrink-0 flex-wrap gap-2">
        <ProjectHierarchyCombobox
          value={project}
          onChange={(next) => {
            setProject(next);
            setBuilding(null);
            setFloor(null);
            setSelected(null);
          }}
        />
        <BuildingHierarchyCombobox
          projectId={project?.id ?? null}
          value={building}
          onChange={(next) => {
            setBuilding(next);
            setFloor(null);
            setSelected(null);
          }}
        />
        <FloorHierarchyCombobox
          buildingId={building?.id ?? null}
          value={floor}
          onChange={(next) => {
            setFloor(next);
            setSelected(null);
          }}
        />
      </div>

      <div className="flex shrink-0 flex-wrap items-center gap-2">
        <div className="inline-flex rounded-lg border border-border bg-background p-0.5">
          <button
            type="button"
            className={cn(
              "inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-[11px] font-medium",
              planView === "2d" ? "bg-muted text-foreground" : "text-muted-foreground hover:text-foreground",
            )}
            aria-pressed={planView === "2d"}
            onClick={() => setPlanView("2d")}
          >
            <Square className="size-3" aria-hidden />
            2D
          </button>
          <button
            type="button"
            className={cn(
              "inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-[11px] font-medium",
              planView === "3d" ? "bg-muted text-foreground" : "text-muted-foreground hover:text-foreground",
            )}
            aria-pressed={planView === "3d"}
            onClick={() => setPlanView("3d")}
          >
            <Box className="size-3" aria-hidden />
            3D
          </button>
        </div>
        {FLOOR_PLAN_STATUS_ORDER.map((state) => {
          const style = AVAILABILITY_PLAN_STYLES[state];
          return (
            <span
              key={state}
              className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-2 py-0.5 text-[11px] text-muted-foreground"
            >
              <span className="size-2 rounded-full" style={{ background: style.dot }} />
              {style.label}
            </span>
          );
        })}
      </div>
      </div>

      <div
        className="flex w-full gap-3 overflow-hidden"
        style={height != null ? { height } : undefined}
      >
        <div className="h-full min-h-0 min-w-0 flex-1">
        {!floor ? (
          <EmptyBoard
            title="Select a floor to see the plan"
            body="Project, building, and floor default to the first option. Change them from the dropdowns."
          />
        ) : floorQuery.isLoading ? (
          <div className="flex h-full items-center justify-center rounded-xl border border-border bg-muted/30">
            <p className="text-sm text-muted-foreground">Loading floor plan…</p>
          </div>
        ) : floorQuery.error ? (
          <EmptyBoard
            title={floorQuery.error instanceof Error ? floorQuery.error.message : "Could not load floor plan"}
          />
        ) : !layout ? (
          <EmptyBoard
            title="No floor plan on file"
            body={
              onSelectRoom
                ? "This floor does not have a layout yet. Try another floor from the dropdowns."
                : "Open this floor in Property Management → Floor plan to draw the layout, then return here."
            }
          />
        ) : planView === "3d" ? (
          <FloorPlanIsoCanvas
            layout={layout}
            rooms={rooms}
            selectedKey={selected?.key ?? null}
            onSelect={selectRoom}
          />
        ) : (
          <FloorPlanCanvas
            layout={layout}
            rooms={rooms}
            selectedKey={selected?.key ?? null}
            onSelect={selectRoom}
          />
        )}
        </div>

        {showCalendar ? (
        <aside className="flex min-h-0 w-[20%] shrink-0 flex-col rounded-xl border border-border bg-background p-3">
          <p className="mb-1 shrink-0 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
            Calendar
          </p>
          <p className="mb-3 shrink-0 text-sm font-medium text-foreground">{formatBoardDate(date)}</p>
          <RoomMonthCalendar
            year={year}
            month={month}
            selectedDay={selectedDay}
            onYearMonthChange={(nextYear, nextMonth) => {
              setYear(nextYear);
              setMonth(nextMonth);
              setSelectedDay((day) => Math.min(day, daysInMonth(nextYear, nextMonth)));
            }}
            onSelectDay={setSelectedDay}
          />
        </aside>
        ) : null}
      </div>

      {onSelectRoom ? null : (
      <RoomAvailabilityDrawer
        open={drawerOpen && selected != null}
        onOpenChange={(next) => {
          setDrawerOpen(next);
          if (!next) setSelected(null);
        }}
        unit={selected}
        planDate={date}
      />
      )}
    </div>
  );
}

function formatBoardDate(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  if (!y || !m || !d) return iso;
  return new Date(y, m - 1, d).toLocaleDateString(undefined, {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function EmptyBoard({ title, body }: { title: string; body?: string }) {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border bg-muted/20 p-6 text-center">
      <LayoutGrid className="size-8 text-muted-foreground/40" aria-hidden />
      <p className="text-sm font-medium text-foreground">{title}</p>
      {body ? <p className="max-w-sm text-xs text-muted-foreground">{body}</p> : null}
    </div>
  );
}
