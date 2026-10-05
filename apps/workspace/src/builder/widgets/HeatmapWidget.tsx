import { useMemo, useState } from "react";
import { WidgetLabel } from "./WidgetLabel";

export interface HeatmapUnit {
  id: number;
  code: string;
  name?: string;
  count: number;
  rentalCount?: number;
  bookingCount?: number;
}

export interface HeatmapFloor {
  id: number;
  name: string;
  floorNumber?: number;
  units: HeatmapUnit[];
}

export interface HeatmapBuilding {
  id: number;
  name: string;
  floors: HeatmapFloor[];
}

export interface HeatmapProject {
  id: number;
  name: string;
  buildings: HeatmapBuilding[];
}

export interface HeatmapData {
  maxCount?: number;
  projects?: HeatmapProject[];
  // Legacy 2D grid support
  rows?: string[];
  cols?: string[];
  values?: number[][];
}

/**
 * Calculates dynamic Hue, Saturation, and Lightness for room occupancy intensity:
 * - Low/Zero count: Muted, low saturation (10-25%), soft neutral background
 * - High count: High saturation (75-90%), vibrant rich emerald green/teal hue
 */
function getUnitColor(count: number, maxCount: number) {
  if (count <= 0) {
    return {
      background: "hsl(140, 10%, 94%)",
      borderColor: "hsl(140, 10%, 86%)",
      color: "#64748b",
    };
  }
  const ratio = maxCount > 0 ? Math.min(1, Math.max(0, count / maxCount)) : 0;
  // Hue: 115 (soft mint) -> 148 (deep emerald)
  const hue = Math.round(115 + ratio * 33);
  // Saturation: 28% -> 90% (less hue/saturation for low counts, high for high counts)
  const sat = Math.round(28 + ratio * 62);
  // Lightness: 86% -> 42%
  const light = Math.round(86 - ratio * 44);
  const textColor = light < 60 ? "#ffffff" : "#0f172a";

  return {
    background: `hsl(${hue}, ${sat}%, ${light}%)`,
    borderColor: `hsl(${hue}, ${sat}%, ${Math.max(20, light - 12)}%)`,
    color: textColor,
  };
}

export default function HeatmapWidget({ label, data }: { label: string; data: HeatmapData }) {
  const projects = useMemo(() => data?.projects ?? [], [data?.projects]);
  const hasHierarchy = projects.length > 0;

  // Selected hierarchy IDs
  const [selectedProjectId, setSelectedProjectId] = useState<number | null>(null);
  const [selectedBuildingId, setSelectedBuildingId] = useState<number | null>(null);
  const [selectedFloorId, setSelectedFloorId] = useState<number | null>(null);
  const [hoveredUnit, setHoveredUnit] = useState<HeatmapUnit | null>(null);
  const [clickedUnit, setClickedUnit] = useState<HeatmapUnit | null>(null);

  // Active Project
  const activeProject = useMemo(() => {
    if (!projects.length) return null;
    return projects.find((p) => p.id === selectedProjectId) ?? projects[0];
  }, [projects, selectedProjectId]);

  // Active Building
  const buildings = useMemo(() => activeProject?.buildings ?? [], [activeProject]);
  const activeBuilding = useMemo(() => {
    if (!buildings.length) return null;
    return buildings.find((b) => b.id === selectedBuildingId) ?? buildings[0];
  }, [buildings, selectedBuildingId]);

  // Active Floor
  const floors = useMemo(() => activeBuilding?.floors ?? [], [activeBuilding]);
  const activeFloor = useMemo(() => {
    if (!floors.length) return null;
    return floors.find((f) => f.id === selectedFloorId) ?? floors[0];
  }, [floors, selectedFloorId]);

  // Active Units
  const units = useMemo(() => activeFloor?.units ?? [], [activeFloor]);

  // Max count for proportional hue/saturation scaling
  const maxCount = useMemo(() => {
    if (data?.maxCount && data.maxCount > 0) return data.maxCount;
    if (units.length === 0) return 1;
    return Math.max(1, ...units.map((u) => u.count));
  }, [data?.maxCount, units]);

  // Total count on current floor
  const floorTotalCount = useMemo(() => units.reduce((acc, u) => acc + (u.count || 0), 0), [units]);
  const activeUnit = clickedUnit ?? hoveredUnit;

  // --- Render Legacy 2D Grid fallback if hierarchy data not present ---
  if (!hasHierarchy && data?.rows && data?.cols && data?.values) {
    const rows = data.rows ?? [];
    const cols = data.cols ?? [];
    const values = data.values ?? [];
    const realValues = values.flat().filter((v): v is number => v != null);
    const avg = realValues.length > 0 ? Math.round(realValues.reduce((sum, v) => sum + v, 0) / realValues.length) : 0;

    return (
      <div className="flex h-full min-h-0 flex-col">
        <div className="mb-1 flex items-start justify-between gap-2">
          <WidgetLabel>{label}</WidgetLabel>
          <span className="shrink-0 text-[11px] font-medium text-muted-foreground">{avg}% avg</span>
        </div>
        <div className="flex min-h-0 flex-1 items-center justify-center overflow-auto">
          <div className="flex flex-col gap-0.5 text-[10px]">
            <div className="flex items-center gap-0.5">
              <div className="w-10 shrink-0" />
              {cols.map((col) => (
                <div key={col} className="w-10 shrink-0 truncate text-center text-muted-foreground">
                  {col}
                </div>
              ))}
            </div>
            {rows.map((row, i) => (
              <div key={row} className="flex items-center gap-0.5">
                <div className="w-10 shrink-0 truncate text-muted-foreground">{row}</div>
                {cols.map((_, j) => {
                  const value = values[i]?.[j] ?? 0;
                  const style = getUnitColor(value, 100);
                  return (
                    <div
                      key={j}
                      className="flex size-9 shrink-0 items-center justify-center rounded text-[10px] font-medium transition-transform hover:scale-105"
                      style={style}
                    >
                      {value}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full min-h-0 flex-col gap-1.5 overflow-hidden">
      {/* Top Header & Cascade Selectors */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 pb-1.5 shrink-0">
        <div className="flex items-center gap-2">
          <WidgetLabel>{label}</WidgetLabel>
          <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-semibold text-primary">
            {units.length} Rooms
          </span>
        </div>

        {/* Project > Building > Floor Selectors */}
        {hasHierarchy && (
          <div className="flex items-center gap-1.5 text-[11px]">
            {projects.length > 1 && (
              <select
                value={activeProject?.id ?? ""}
                onChange={(e) => {
                  const pId = Number(e.target.value);
                  setSelectedProjectId(pId);
                  setSelectedBuildingId(null);
                  setSelectedFloorId(null);
                  setClickedUnit(null);
                }}
                className="h-6 rounded border border-border bg-background px-1.5 text-[11px] font-medium text-foreground shadow-2xs focus:outline-none focus:ring-1 focus:ring-primary"
              >
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            )}

            {buildings.length > 1 && (
              <select
                value={activeBuilding?.id ?? ""}
                onChange={(e) => {
                  const bId = Number(e.target.value);
                  setSelectedBuildingId(bId);
                  setSelectedFloorId(null);
                  setClickedUnit(null);
                }}
                className="h-6 rounded border border-border bg-background px-1.5 text-[11px] font-medium text-foreground shadow-2xs focus:outline-none focus:ring-1 focus:ring-primary"
              >
                {buildings.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            )}

            <select
              value={activeFloor?.id ?? ""}
              onChange={(e) => {
                const fId = Number(e.target.value);
                setSelectedFloorId(fId);
                setClickedUnit(null);
              }}
              className="h-6 rounded border border-border bg-background px-1.5 text-[11px] font-medium text-foreground shadow-2xs focus:outline-none focus:ring-1 focus:ring-primary"
            >
              {floors.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Main Heatmap Grid of Room Blocks (sized to fit L card with no/minimal scroll) */}
      <div className="flex min-h-0 flex-1 items-start justify-center overflow-auto rounded-lg bg-muted/20 p-2">
        {units.length === 0 ? (
          <div className="flex h-full items-center justify-center text-xs text-muted-foreground">
            No rooms recorded for this floor.
          </div>
        ) : (
          <div className="grid w-full grid-cols-[repeat(auto-fill,minmax(32px,1fr))] gap-1.5">
            {units.map((unit) => {
              const isSelected = activeUnit?.id === unit.id;
              const style = getUnitColor(unit.count, maxCount);

              return (
                <button
                  key={unit.id}
                  type="button"
                  onClick={() => setClickedUnit(clickedUnit?.id === unit.id ? null : unit)}
                  onMouseEnter={() => setHoveredUnit(unit)}
                  onMouseLeave={() => setHoveredUnit(null)}
                  className={`group relative flex aspect-square flex-col items-center justify-center rounded-md border text-[10px] font-semibold transition-all duration-150 cursor-pointer shadow-2xs ${
                    isSelected ? "ring-2 ring-foreground ring-offset-1 z-10 scale-105" : "hover:scale-105 hover:z-10"
                  }`}
                  style={style}
                  title={`${unit.code || unit.name}: Total ${unit.count} (Rentals: ${unit.rentalCount ?? 0}, Bookings: ${unit.bookingCount ?? 0})`}
                >
                  <span className="w-full truncate px-0.5 text-center leading-tight text-[9px]">
                    {unit.code || unit.id}
                  </span>
                  <span className="text-[8px] font-normal opacity-85 leading-none">
                    {unit.count}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Bottom Info Bar & Hue/Saturation Intensity Scale */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-1 text-[10px]">
        <div className="min-w-0 truncate text-muted-foreground">
          {activeUnit ? (
            <span className="flex items-center gap-1.5">
              <span className="font-bold text-foreground">{activeUnit.code || `Room #${activeUnit.id}`}</span>
              <span>—</span>
              <span>
                Total: <strong className="text-foreground">{activeUnit.count}</strong>
              </span>
              <span className="text-muted-foreground/80">
                (Rentals: {activeUnit.rentalCount ?? 0} · Bookings: {activeUnit.bookingCount ?? 0})
              </span>
            </span>
          ) : (
            <span>
              Floor Total: <strong className="text-foreground">{floorTotalCount}</strong> counts across {units.length} rooms
            </span>
          )}
        </div>

        {/* Dynamic Hue & Saturation Legend */}
        <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground shrink-0">
          <span>Low (0)</span>
          <div
            className="h-2 w-14 rounded-full border border-border/50"
            style={{
              background: "linear-gradient(to right, hsl(140,10%,94%), hsl(125,50%,72%), hsl(148,90%,42%))",
            }}
            title="Low Hue & Saturation -> High Hue & Saturation"
          />
          <span>High ({maxCount})</span>
        </div>
      </div>
    </div>
  );
}
