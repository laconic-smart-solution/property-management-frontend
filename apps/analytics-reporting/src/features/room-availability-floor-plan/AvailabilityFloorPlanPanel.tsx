import { useEffect, useMemo, useState } from "react";
import type { LayoutJSON } from "@property-management/features/floor-plan/floor-plan.types";
import { LayoutGrid } from "lucide-react";
import { cn } from "@repo/ui";
import type { AvailabilityUnitDto } from "@analytics-reporting/shared/types/prty-availability-api.types";
import { prtyFloorService } from "@analytics-reporting/shared/services/prty-floor.service";
import { AvailabilityFloorPlanViewer } from "./AvailabilityFloorPlanViewer";
import { buildAvailabilityUnitLookup } from "./lib/unit-lookup";
import { parseFloorLayout } from "./lib/parse-floor-layout";

type Props = {
  floorId: number;
  units: AvailabilityUnitDto[];
  selectedUnitId: number | null;
  onSelectUnitId: (unitId: number | null) => void;
  /** When set, units NOT in this set are dimmed on the plan (free-time filter highlight). */
  highlightedUnitIds?: Set<number> | null;
  className?: string;
  /** Pixel height of the floor plan viewport. */
  height?: number;
};

/**
 * Canvas floor plan for room availability (same layout JSON as property floor detail),
 * wrapped in a zoom + pan viewer.
 */
export function AvailabilityFloorPlanPanel({
  floorId,
  units,
  selectedUnitId,
  onSelectUnitId,
  highlightedUnitIds,
  className,
  height = 480,
}: Props) {
  const [layout, setLayout] = useState<LayoutJSON | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    setLayout(null);
    void prtyFloorService
      .getById(floorId)
      .then((floor) => {
        if (!active) return;
        const parsed = parseFloorLayout(floor.layout);
        if (!parsed) {
          setLayout(null);
          setError("This floor has no saved layout yet. Add a floor plan in Property Management.");
        } else {
          setLayout(parsed);
          setError(null);
        }
      })
      .catch((e: unknown) => {
        if (!active) return;
        setLayout(null);
        setError(e instanceof Error ? e.message : "Could not load floor plan");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [floorId]);

  const unitLookup = useMemo(() => buildAvailabilityUnitLookup(units), [units]);

  if (loading) {
    return (
      <div
        className={cn(
          "flex items-center justify-center rounded-lg border border-stone-200 bg-stone-50/60",
          className,
        )}
        style={{ minHeight: height, height }}
      >
        <p className="text-sm text-stone-500">Loading floor plan…</p>
      </div>
    );
  }

  if (error || !layout) {
    return (
      <div
        className={cn(
          "flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-stone-300 bg-stone-50/80 p-6 text-center",
          className,
        )}
        style={{ minHeight: height }}
      >
        <LayoutGrid className="size-8 text-stone-300" aria-hidden />
        <p className="text-sm font-medium text-stone-700">
          {error ?? "No floor plan on file"}
        </p>
        <p className="max-w-xs text-xs text-stone-500">
          Open the floor in Property Management → Floor plan tab to draw the layout, then return
          here.
        </p>
      </div>
    );
  }

  return (
    <AvailabilityFloorPlanViewer
      layout={layout}
      unitLookup={unitLookup}
      selectedUnitId={selectedUnitId}
      onSelectUnitId={onSelectUnitId}
      highlightedUnitIds={highlightedUnitIds ?? null}
      className={className}
      minHeight={height}
    />
  );
}
