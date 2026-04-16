import { useCallback, useEffect, useMemo, useState } from "react";
import type { LayoutJSON } from "@property-management/features/floor-plan/floor-plan.types";
import { cn } from "@repo/ui";
import { Drawer } from "vaul";
import {
  floorTypeFilters,
  unitTypeKey,
  type UnitTypeFilter,
} from "../constants";
import {
  clusterBlocksByUnit,
  clusterUnitId,
  isBookableCluster,
} from "../lib/group-units";
import type { FloorPlanViewerProps } from "../types";
import { FloorPlanLegend } from "./FloorPlanLegend";
import { FloorPlanSvg } from "./FloorPlanSvg";
import { UnitDetailContent } from "./UnitDetailContent";

function useIsNarrow(breakpoint = 640) {
  const [narrow, setNarrow] = useState(
    () =>
      typeof window !== "undefined" &&
      window.matchMedia(`(max-width: ${breakpoint}px)`).matches,
  );
  useEffect(() => {
    const mq = window.matchMedia(`(max-width: ${breakpoint}px)`);
    const fn = () => setNarrow(mq.matches);
    mq.addEventListener("change", fn);
    return () => mq.removeEventListener("change", fn);
  }, [breakpoint]);
  return narrow;
}

function countBookableUnits(layout: LayoutJSON): number {
  const m = clusterBlocksByUnit(layout);
  let n = 0;
  for (const [, blocks] of m) {
    if (isBookableCluster(blocks)) n++;
  }
  return n;
}

function blocksForUnitId(
  layout: LayoutJSON,
  unitId: string,
):
  | import("@property-management/features/floor-plan/floor-plan.types").BlockData[]
  | null {
  const m = clusterBlocksByUnit(layout);
  for (const [, blocks] of m) {
    if (clusterUnitId(blocks) === unitId) return blocks;
  }
  return null;
}

export function FloorPlanViewer({
  layout,
  availabilityData,
  onBookUnit,
  onUnitClick,
  floorTitle = "Floor plan",
  floorSubtitle = "Select a space to view details and book",
  locationLine,
  loading = false,
}: FloorPlanViewerProps) {
  const narrow = useIsNarrow(640);
  const [filterType, setFilterType] = useState<UnitTypeFilter>("ALL");
  const [selectedUnitId, setSelectedUnitId] = useState<string | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const filterOptions = useMemo(() => floorTypeFilters(layout), [layout]);

  const availabilityByUnitId = useMemo(() => {
    const m = new Map<string, (typeof availabilityData)[0]>();
    for (const a of availabilityData) m.set(a.unit_id, a);
    return m;
  }, [availabilityData]);

  useEffect(() => {
    setSelectedUnitId(null);
    setSheetOpen(false);
  }, [filterType]);

  useEffect(() => {
    if (!selectedUnitId) setSheetOpen(false);
  }, [selectedUnitId]);

  const handleSelectUnit = useCallback(
    (id: string | null) => {
      setSelectedUnitId(id);
      if (id) {
        onUnitClick?.(id);
        if (narrow) setSheetOpen(true);
      }
    },
    [narrow, onUnitClick],
  );

  const handleBackground = useCallback(() => {
    setSelectedUnitId(null);
    setSheetOpen(false);
  }, []);

  const bookableCount = useMemo(() => countBookableUnits(layout), [layout]);

  const selectedBlocks = useMemo(
    () => (selectedUnitId ? blocksForUnitId(layout, selectedUnitId) : null),
    [layout, selectedUnitId],
  );

  const selectedAvailability = selectedUnitId
    ? availabilityByUnitId.get(selectedUnitId)
    : undefined;

  const filterEmpty =
    filterType !== "ALL" &&
    !layout.blocks.some((b) => unitTypeKey(b.unit_data) === filterType);

  const detail = selectedBlocks && selectedAvailability && (
    <UnitDetailContent
      blocks={selectedBlocks}
      availability={selectedAvailability}
      locationLine={locationLine ?? floorSubtitle}
      onClose={() => {
        setSelectedUnitId(null);
        setSheetOpen(false);
      }}
      onBookUnit={onBookUnit}
    />
  );

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-10 w-2/3 animate-pulse rounded-lg bg-muted" />
        <div className="h-[320px] animate-pulse rounded-xl bg-muted md:h-[420px]" />
      </div>
    );
  }

  if (bookableCount === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border py-16 text-center">
        <p className="font-medium text-foreground">No spaces on this floor</p>
        <p className="mt-2 max-w-sm text-sm text-muted-foreground">
          Try a different floor or building.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold text-foreground md:text-xl">
          {floorTitle}
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">{floorSubtitle}</p>
      </div>

      {filterEmpty ? (
        <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-950">
          No{" "}
          {(
            filterOptions.find((option) => option.value === filterType)
              ?.label ?? "matching spaces"
          ).toLowerCase()}{" "}
          on this floor. Try another filter.
        </p>
      ) : null}

      <div className="flex snap-x snap-mandatory gap-2 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {filterOptions.map((t) => (
          <button
            key={t.value}
            type="button"
            onClick={() => setFilterType(t.value)}
            className={cn(
              "snap-start shrink-0 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
              filterType === t.value
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-card text-muted-foreground hover:bg-muted",
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div>
        <div
          className={cn(
            "flex gap-4",
            !narrow && "flex-row",
            narrow && "flex-col",
          )}
        >
          <div
            className={cn(
              "min-h-[60vh] min-w-0 overflow-auto rounded-xl border border-border bg-card",
              !narrow && "flex-[1_1_65%] lg:flex-[1_1_70%]",
              narrow &&
                "max-h-[55vh] w-full touch-pan-x touch-pan-y touch-pinch-zoom",
            )}
          >
            <FloorPlanSvg
              layout={layout}
              availabilityByUnitId={availabilityByUnitId}
              selectedUnitId={selectedUnitId}
              filterType={filterType}
              onSelectUnit={handleSelectUnit}
              onBackgroundClick={handleBackground}
            />
          </div>

          {!narrow && (
            <aside className="hidden w-[280px] shrink-0 flex-col rounded-xl border border-border bg-card p-4 shadow-sm sm:flex">
              {selectedUnitId && detail ? (
                detail
              ) : (
                <p className="text-sm text-muted-foreground">
                  Click a unit on the map to view details and book.
                </p>
              )}
            </aside>
          )}
        </div>

        <FloorPlanLegend layout={layout} />
      </div>

      {narrow ? (
        <Drawer.Root
          open={sheetOpen && !!selectedUnitId}
          onOpenChange={(open) => {
            setSheetOpen(open);
            if (!open) setSelectedUnitId(null);
          }}
        >
          <Drawer.Portal>
            <Drawer.Overlay className="fixed inset-0 z-50 bg-stone-900/40" />
            <Drawer.Content className="fixed bottom-0 left-0 right-0 z-50 flex max-h-[88vh] flex-col rounded-t-xl border border-border bg-background outline-none">
              <div
                className="mx-auto mt-2 h-1 w-8 shrink-0 rounded-full bg-stone-300"
                aria-hidden
              />
              <Drawer.Title className="sr-only">Unit details</Drawer.Title>
              <Drawer.Description className="sr-only">
                Booking details and time slots for the selected unit.
              </Drawer.Description>
              <div className="flex-1 overflow-y-auto px-4 pb-6 pt-2">
                {detail}
              </div>
            </Drawer.Content>
          </Drawer.Portal>
        </Drawer.Root>
      ) : null}
    </div>
  );
}
